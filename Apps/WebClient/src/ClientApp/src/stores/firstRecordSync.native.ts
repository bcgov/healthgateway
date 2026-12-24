import { AppState } from "react-native";

import { DataSource, getDataSource } from "@/constants/dataSource";
import {
    EntryType,
    entryTypes as allEntryTypes,
    ServiceName,
} from "@/constants/entryType";
import { LoadStatus } from "@/models/datasetState";
import type { Dependent } from "@/models/dependent";
import { PatientDataType } from "@/models/patientData";
import { isFullyRegisteredUser } from "@/navigation/userState";
import { describeError, logger } from "@/services/logger";
import { entryTypeToPatientDataTypeMap } from "@/services/patientData.service";
import { COPY_DECLINED, recordCache } from "@/services/recordCache";
import { sessionGeneration } from "@/services/sessionFence";
import { ConfigUtil } from "@/utils/configUtil";
import { isDependentExpired } from "@/utils/dependentAge";
import {
    isDependentPending,
    selectDependentImmunizationDelayHours,
} from "@/utils/dependentPending";

import { useAppLockStore } from "./appLock.store";
import { refreshTokenIfDue, useAuthStore } from "./auth.store";
import { useClinicalDocumentStore } from "./clinicalDocument.store";
import { useCommentStore } from "./comment.store";
import {
    selectFeatureToggles,
    selectWebConfig,
    useConfigStore,
} from "./config.store";
import { selectIsLive, useConnectivityStore } from "./connectivity.store";
import { useCovid19TestResultStore } from "./covid19TestResult.store";
import { useDependentStore } from "./dependent.store";
import { useHealthVisitStore } from "./healthVisit.store";
import { useHospitalVisitStore } from "./hospitalVisit.store";
import { useImmunizationStore } from "./immunization.store";
import { useLabResultStore } from "./labResult.store";
import {
    forgetFromLastCopy,
    seedRecords,
    type SnapshotData,
} from "./localSession";
import { useMedicationStore } from "./medication.store";
import { useNoteStore } from "./note.store";
import { usePatientDataStore } from "./patientData.store";
import {
    clearDatasetRecords,
    markDatasetStale,
    refreshDependentsAndRecords,
} from "./refreshDatasets";
import {
    allowDataset,
    clearDatasetFailures,
    datasetFailedAt,
    datasetKey,
    datasetRefreshedAt,
    forgetDataset,
    isDatasetCleared,
    isDatasetStale,
    markDatasetFailed,
    markDatasetRefreshed,
    resetSavedCopyState,
    setCopyReadFor,
    setCopyReadRetry,
} from "./savedCopyState";
import { useSpecialAuthorityRequestStore } from "./specialAuthorityRequest.store";
import { useUserStore } from "./user.store";

/** After a data API failed: not asked for again before this, at the next check. */
const RETRY_FAILED_MS = 5 * 60 * 1000;
/** As long as the Refreshing pill: says it started, without making anyone wait for it. */
const PILL_MS = 1200;
/** Failures stay quiet until this at most; anything slower (lab results can take minutes) still arrives and is saved. */
const QUIET_MAX_MS = 180000;

const perPerson =
    <S>(store: { getState: () => { states: Record<string, S> } }) =>
    (hdid: string) =>
        store.getState().states[hdid];

const retrievers: Partial<
    Record<
        EntryType,
        {
            /** its name in the saved copy */
            name: string;
            retrieve: (hdid: string) => Promise<unknown>;
            state: (hdid: string) => { status?: LoadStatus } | undefined;
            /** PHSA still refreshing: resolves once the store's re-queries end; undefined when none is waiting. */
            whenRefreshSettled?: (hdid: string) => Promise<void> | undefined;
        }
    >
> = {
    [EntryType.Immunization]: {
        name: "immunization",
        retrieve: (h) =>
            useImmunizationStore.getState().retrieveImmunizations(h),
        state: perPerson(useImmunizationStore),
    },
    [EntryType.Medication]: {
        name: "medication",
        retrieve: (h) => useMedicationStore.getState().retrieveMedications(h),
        state: perPerson(useMedicationStore),
    },
    [EntryType.LabResult]: {
        name: "labResult",
        retrieve: (h) => useLabResultStore.getState().retrieveLabResults(h),
        state: perPerson(useLabResultStore),
        whenRefreshSettled: (h) =>
            useLabResultStore.getState().whenRefreshSettled(h),
    },
    [EntryType.Covid19TestResult]: {
        name: "covid19TestResult",
        retrieve: (h) =>
            useCovid19TestResultStore.getState().retrieveCovid19TestResults(h),
        state: perPerson(useCovid19TestResultStore),
        whenRefreshSettled: (h) =>
            useCovid19TestResultStore.getState().whenRefreshSettled(h),
    },
    [EntryType.HealthVisit]: {
        name: "healthVisit",
        retrieve: (h) => useHealthVisitStore.getState().retrieve(h),
        state: perPerson(useHealthVisitStore),
    },
    [EntryType.Note]: {
        name: "notes",
        retrieve: (h) => useNoteStore.getState().retrieveNotes(h),
        state: () => useNoteStore.getState(),
    },
    [EntryType.SpecialAuthorityRequest]: {
        name: "specialAuthorityRequest",
        retrieve: (h) =>
            useSpecialAuthorityRequestStore
                .getState()
                .retrieveSpecialAuthorityRequests(h),
        state: perPerson(useSpecialAuthorityRequestStore),
    },
    [EntryType.ClinicalDocument]: {
        name: "clinicalDocument",
        retrieve: (h) => useClinicalDocumentStore.getState().retrieve(h),
        state: perPerson(useClinicalDocumentStore),
    },
    [EntryType.HospitalVisit]: {
        name: "hospitalVisit",
        retrieve: (h) =>
            useHospitalVisitStore.getState().retrieveHospitalVisits(h),
        state: perPerson(useHospitalVisitStore),
    },
};

/**
 * Whether a dataset really came back. Fetches can finish without throwing and still not have records: a failed result, or
 * lab results PHSA never finished refreshing (`recordOutcome`). Protected medications count: only the user's word can
 * open them, so no refresh could.
 */
const isComplete = (state: { status?: LoadStatus } | undefined) =>
    state?.status === LoadStatus.LOADED ||
    state?.status === LoadStatus.PROTECTED;

/**
 * Lab and COVID-19 results PHSA is still refreshing come back unfinished, and their store asks again after a while: this
 * resolves when it stops asking. Undefined when nothing is waiting, so the outcome is known now.
 */
const refreshInProgress = (
    person: string,
    name: string
): Promise<void> | undefined =>
    Object.values(retrievers)
        .find((r) => r.name === name)
        ?.whenRefreshSettled?.(person);

/** `settled`, or `QUIET_MAX_MS` if that comes first. */
function atMostQuietMax(settled: Promise<void>): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    return Promise.race([
        settled,
        new Promise<void>((resolve) => {
            timer = setTimeout(resolve, QUIET_MAX_MS);
        }),
    ]).finally(() => clearTimeout(timer));
}

/** Where a data API's records and status are, by its name in the copy. */
const datasetState = (
    person: string,
    name: string
): { status?: LoadStatus } | undefined => {
    if (name === "comments") {
        return useCommentStore.getState();
    }
    if (name === "dependents") {
        return useDependentStore.getState();
    }
    if (name === "patientData") {
        return usePatientDataStore.getState().states[person];
    }
    return Object.values(retrievers)
        .find((r) => r.name === name)
        ?.state(person);
};

/** Data APIs whose outcome already waits for PHSA: one wait each, however many pulls or resyncs ended meanwhile. */
const awaitingOutcome = new Set<string>();

/**
 * Records how a data API's fetch ended: its time, or its failure. One PHSA is still refreshing has no outcome yet: it is
 * recorded when the store stops asking, however long that takes. Nothing is recorded once the login that fetched it has
 * ended: the saved-copy state is the next login's by then. Logging out resets the stores, which ends every wait.
 */
function recordOutcome(person: string, name: string, session: number): void {
    if (session !== sessionGeneration()) {
        return;
    }
    const key = datasetKey(person, name);
    const pending = refreshInProgress(person, name);
    if (pending) {
        if (!awaitingOutcome.has(key)) {
            awaitingOutcome.add(key);
            void pending.then(() => {
                awaitingOutcome.delete(key);
                recordOutcome(person, name, session);
            });
        }
        return;
    }
    if (isComplete(datasetState(person, name))) {
        markDatasetRefreshed(key, Date.now());
    } else {
        markDatasetFailed(key, Date.now());
    }
}

/**
 * Due: no refresh that finished, or one past its lifetime (`datasetLifetimeMs`), and not one that failed moments ago, nor
 * one PHSA is still refreshing: asking again would only start it over.
 */
const isDue = (person: string, name: string) => {
    const key = datasetKey(person, name);
    if (isDatasetCleared(key) || refreshInProgress(person, name)) {
        return false;
    }
    const now = Date.now();
    const refreshedAt = datasetRefreshedAt(key);
    if (refreshedAt !== undefined && !isDatasetStale(refreshedAt, name, now)) {
        return false;
    }
    const failedAt = datasetFailedAt(key);
    return failedAt === undefined || now - failedAt >= RETRY_FAILED_MS;
};

/**
 * One data API's refresh, when it is due. One failure stops nothing else, and says nothing to the user: opening the page
 * tries again. Lab results PHSA is still refreshing aren't a failure: this waits up to `QUIET_MAX_MS` for them, and
 * after that they are recorded whenever they come (`recordOutcome`).
 */
async function refresh(
    person: string,
    name: string,
    retrieve: () => Promise<unknown>,
    force = false
): Promise<void> {
    if (!force && !isDue(person, name)) {
        return;
    }
    const session = sessionGeneration();
    markDatasetStale(name, person);
    try {
        await retrieve();
    } catch (error) {
        logger.debug(`Background sync: ${describeError(error)}`);
    }
    const pending = refreshInProgress(person, name);
    if (pending) {
        await atMostQuietMax(pending);
    }
    recordOutcome(person, name, session);
}

const allowedTypes = (entryTypes: EntryType[]) => {
    const { blockedDataSources } = useUserStore.getState().user;
    return entryTypes.filter(
        (t) => !blockedDataSources.includes(getDataSource(t))
    );
};

const patientDataFor = (
    allowed: EntryType[],
    extraPatientData: PatientDataType[]
) => [
    ...allowed.flatMap((t) => {
        const type = entryTypeToPatientDataTypeMap.get(t);
        return type ? [type] : [];
    }),
    ...extraPatientData,
];

/** The same rule as the timeline's first load, for one person. */
async function retrievePerson(
    hdid: string,
    entryTypes: EntryType[],
    extraPatientData: PatientDataType[] = []
): Promise<void> {
    const allowed = allowedTypes(entryTypes);
    const patientData = patientDataFor(allowed, extraPatientData);
    await Promise.all([
        ...allowed.flatMap((t) => {
            const dataset = retrievers[t];
            return dataset
                ? [refresh(hdid, dataset.name, () => dataset.retrieve(hdid))]
                : [];
        }),
        ...(patientData.length > 0
            ? [
                  refresh(hdid, "patientData", () =>
                      usePatientDataStore
                          .getState()
                          .retrievePatientData(hdid, patientData)
                  ),
              ]
            : []),
    ]);
}

const dependentTypes = () => {
    const toggles = selectFeatureToggles(useConfigStore.getState())?.dependents;
    return (
        toggles?.timelineEnabled
            ? allEntryTypes
                  .map((d) => d.type)
                  .filter((t) => t !== EntryType.Note)
            : [
                  EntryType.Immunization,
                  EntryType.LabResult,
                  EntryType.ClinicalDocument,
              ]
    ).filter((t) => ConfigUtil.isDependentDatasetEnabled(t));
};

/** A dependent's data APIs: without immunizations while they are pending, as PHSA has none for them yet. */
const dependentTypesFor = (dependent: Dependent): EntryType[] => {
    const delayHours = selectDependentImmunizationDelayHours(
        useConfigStore.getState()
    );
    return dependentTypes().filter(
        (t) =>
            t !== EntryType.Immunization ||
            !isDependentPending(dependent, delayHours)
    );
};

const dependentsEnabled = () =>
    selectFeatureToggles(useConfigStore.getState())?.dependents?.enabled ??
    false;

const currentDependents = () => {
    const maxAge =
        selectWebConfig(useConfigStore.getState())?.maxDependentAge ?? 0;
    return useDependentStore
        .getState()
        .dependents.filter((d) => !isDependentExpired(d, maxAge));
};

async function retrieveDependents(hdid: string): Promise<void> {
    if (!dependentsEnabled()) {
        return;
    }
    await refresh(hdid, "dependents", () =>
        useDependentStore.getState().retrieveDependents(hdid, false)
    );
    // one at a time: someone with several dependents should not hit the rate limit
    for (const dependent of currentDependents()) {
        const ownerId = dependent.ownerId;
        const types = dependentTypesFor(dependent);
        // a dependent's immunizations come from their own call, not the user's. It runs alongside the other datasets,
        // as it did inside retrievePerson, so a slow one (lab results PHSA is refreshing) does not hold it back.
        const loads = [
            retrievePerson(
                ownerId,
                types.filter((t) => t !== EntryType.Immunization)
            ),
        ];
        if (allowedTypes(types).includes(EntryType.Immunization)) {
            loads.push(
                refresh(ownerId, "immunization", () =>
                    useImmunizationStore
                        .getState()
                        .retrieveDependentImmunizations(ownerId)
                )
            );
        }
        await Promise.all(loads);
    }
}

const selfTypes = () =>
    allEntryTypes
        .map((d) => d.type)
        .filter((t) => ConfigUtil.isDatasetEnabled(t));

const organDonorData = () =>
    ConfigUtil.isServiceEnabled(ServiceName.OrganDonorRegistration) &&
    !useUserStore
        .getState()
        .user.blockedDataSources.includes(DataSource.OrganDonorRegistration)
        ? [PatientDataType.OrganDonorRegistrationStatus]
        : [];

const commentsEnabled = () =>
    selectWebConfig(useConfigStore.getState())?.featureToggleConfiguration
        .timeline.comment ?? false;

async function syncEverything(hdid: string): Promise<void> {
    await Promise.all([
        retrievePerson(hdid, selfTypes(), organDonorData()),
        ...(commentsEnabled()
            ? [
                  refresh(hdid, "comments", () =>
                      useCommentStore.getState().retrieveComments(hdid)
                  ),
              ]
            : []),
        retrieveDependents(hdid),
    ]);
}

export interface CachedDataset {
    key: string;
    person: string;
    name: string;
}

/** One person's data APIs, by their names in the saved copy. */
const personDatasets = (
    person: string,
    entryTypes: EntryType[],
    extraPatientData: PatientDataType[] = []
): CachedDataset[] => {
    const allowed = allowedTypes(entryTypes);
    const names = allowed.flatMap((t) => {
        const name = retrievers[t]?.name;
        return name ? [name] : [];
    });
    if (patientDataFor(allowed, extraPatientData).length > 0) {
        names.push("patientData");
    }
    return names.map((name) => ({
        key: datasetKey(person, name),
        person,
        name,
    }));
};

/** Every data API the copy should hold for this login. */
export const cachedDatasets = (hdid: string): CachedDataset[] => [
    ...personDatasets(hdid, selfTypes(), organDonorData()),
    ...(commentsEnabled()
        ? [
              {
                  key: datasetKey(hdid, "comments"),
                  person: hdid,
                  name: "comments",
              },
          ]
        : []),
    ...(dependentsEnabled()
        ? [
              {
                  key: datasetKey(hdid, "dependents"),
                  person: hdid,
                  name: "dependents",
              },
              ...currentDependents().flatMap((d) =>
                  personDatasets(d.ownerId, dependentTypesFor(d))
              ),
          ]
        : []),
];

const allKeys = (hdid: string) => cachedDatasets(hdid).map((d) => d.key);
const dueKeys = (hdid: string) =>
    cachedDatasets(hdid)
        .filter((d) => isDue(d.person, d.name))
        .map((d) => d.key);

/** A dataset's fetch, for a refresh asked for by hand. */
const refreshByHand = (hdid: string, { person, name }: CachedDataset) => {
    if (name === "comments") {
        return refresh(
            person,
            name,
            () => useCommentStore.getState().retrieveComments(person),
            true
        );
    }
    if (name === "dependents") {
        return refresh(
            person,
            name,
            () =>
                useDependentStore.getState().retrieveDependents(person, false),
            true
        );
    }
    if (name === "patientData") {
        return refresh(
            person,
            name,
            () =>
                usePatientDataStore
                    .getState()
                    .retrievePatientData(
                        person,
                        person === hdid
                            ? patientDataFor(
                                  allowedTypes(selfTypes()),
                                  organDonorData()
                              )
                            : patientDataFor(allowedTypes(dependentTypes()), [])
                    ),
            true
        );
    }
    if (name === "immunization" && person !== hdid) {
        return refresh(
            person,
            name,
            () =>
                useImmunizationStore
                    .getState()
                    .retrieveDependentImmunizations(person),
            true
        );
    }
    const dataset = Object.values(retrievers).find((r) => r.name === name);
    return dataset
        ? refresh(person, name, () => dataset.retrieve(person), true)
        : Promise.resolve();
};

let refreshesByHand = 0;
/** Failures stay quiet, as in the background: the Security page shows them against the dataset. */
async function quietly(work: () => Promise<unknown>): Promise<void> {
    refreshesByHand += 1;
    useConnectivityStore.getState().setSyncing(true);
    try {
        await work();
    } finally {
        refreshesByHand -= 1;
        // this change also saves the copy
        if (refreshesByHand === 0) {
            useConnectivityStore.getState().setSyncing(false);
        }
    }
}

/** Security page: fetches one data API now, whatever its age. */
export async function resyncDataset(
    hdid: string,
    dataset: CachedDataset
): Promise<void> {
    allowDataset(dataset.key);
    await quietly(() => refreshByHand(hdid, dataset));
}

/** Security page: fetches everything now, whatever its age. One person at a time, as in the background. */
export async function resyncAllDatasets(hdid: string): Promise<void> {
    await quietly(async () => {
        const dependentsList = cachedDatasets(hdid).filter(
            (d) => d.name === "dependents"
        );
        for (const dataset of dependentsList) {
            allowDataset(dataset.key);
            await refreshByHand(hdid, dataset);
        }
        const datasets = cachedDatasets(hdid).filter(
            (d) => d.name !== "dependents"
        );
        for (const person of new Set(datasets.map((d) => d.person))) {
            await Promise.all(
                datasets
                    .filter((d) => d.person === person)
                    .map((dataset) => {
                        allowDataset(dataset.key);
                        return refreshByHand(hdid, dataset);
                    })
            );
        }
    });
}

/**
 * Pull to refresh, with device security on: fetches the named data APIs of `person` (the user or a dependent) now, whatever
 * their age, and records each one's time, or its failure, when its own fetch ends, as the background sync does. Called
 * before the page starts its own fetches: the stores share a request in flight (and a patient data call covers any that
 * asks for fewer types), so the page's fetches join these and nothing is asked twice.
 */
export function pullDatasets(person: string, names: string[]): Promise<void> {
    const hdid = useUserStore.getState().user.hdid;
    if (!hdid || !useAppLockStore.getState().enabled) {
        return Promise.resolve();
    }
    const datasets = cachedDatasets(hdid).filter(
        (d) => d.person === person && names.includes(d.name)
    );
    return Promise.all(
        datasets.map((dataset) => {
            allowDataset(dataset.key);
            return refreshByHand(hdid, dataset);
        })
    ).then(() => undefined);
}

/**
 * Dependents pull to refresh: the list and the dependents' records it fetched again (`refreshDependentsAndRecords`),
 * then, with device security on, each one's time, or its failure, as the background sync records them. Lab results PHSA
 * is still refreshing are recorded when their answer comes, after the pull has ended.
 */
export async function pullDependents(hdid: string): Promise<void> {
    const session = sessionGeneration();
    let refreshed: { person: string; name: string }[] = [];
    try {
        refreshed = await refreshDependentsAndRecords(hdid);
    } finally {
        if (useAppLockStore.getState().enabled) {
            // the list itself failed: nothing after it ran
            const results =
                refreshed.length > 0
                    ? refreshed
                    : [{ person: hdid, name: "dependents" }];
            for (const { person, name } of results) {
                allowDataset(datasetKey(person, name));
                // a refresh in progress is recorded when its answer comes, without holding the pull's spinner for it
                recordOutcome(person, name, session);
            }
        }
    }
}

/** Every data API `person` has in the copy, apart from the dependents list: what a page of their records pulls. */
export const pulledRecordNames = (person: string): string[] => {
    const hdid = useUserStore.getState().user.hdid;
    if (!hdid) {
        return [];
    }
    return cachedDatasets(hdid)
        .filter((d) => d.person === person && d.name !== "dependents")
        .map((d) => d.name);
};

/** Security page: removes one data API's records until the next launch or a resync. Opening its page still fetches it. */
export function clearDataset(dataset: CachedDataset): void {
    clearDatasetRecords(dataset.name, dataset.person);
    forgetFromLastCopy(dataset.person, dataset.name);
    forgetDataset(dataset.key);
}

/** Security page: removes this person's records and saved copy. Anyone else's stays: only Reset App removes those. */
export async function clearAllDatasets(hdid: string): Promise<void> {
    cachedDatasets(hdid).forEach(clearDataset);
    await recordCache.removeFor(hdid);
}

/**
 * Native, with device security: the saved copy is what the app shows. It opens straight away on launch, and each data API
 * is only fetched again, in the background, when it has no finished copy or one past its lifetime (`datasetLifetimeMs`).
 * That is checked at launch, on return to the foreground, and when signing in, unlocking or the connection changes; not on
 * a timer. One that fails is retried on its own, no sooner than `RETRY_FAILED_MS`, and doesn't hold back the rest.
 * Otherwise new records come from pulling to refresh or the Security page. Logging out, or another person logging in, keeps the copy for that
 * person's next login.
 * Reading it may make the OS ask. Turned down, the first save asks again, as it can't overwrite an unread copy; turned down
 * twice, this login has no saved copy: nothing here runs, and pages fetch into their stores as they would without device security.
 */
export function startFirstRecordSync(): () => void {
    let loadedFor: string | undefined;
    let running = false;
    let gaveUp = false;
    let pillTimer: ReturnType<typeof setTimeout> | undefined;
    let quietTimer: ReturnType<typeof setTimeout> | undefined;
    let nextAttemptAt = 0;
    let copyDeclines = 0;
    /** Waiting for the first save to ask again, or for good once that was turned down too. */
    let copyDeclined = false;

    const run = async (hdid: string) => {
        running = true;
        const session = sessionGeneration();
        const ended = () => session !== sessionGeneration();
        if (loadedFor !== hdid) {
            const copy = await recordCache.load<SnapshotData>(hdid);
            if (ended()) {
                return;
            }
            if (copy === COPY_DECLINED) {
                running = false;
                copyDeclined = true;
                copyDeclines += 1;
                if (copyDeclines === 1) {
                    setCopyReadRetry(() => {
                        copyDeclined = false;
                        check();
                    });
                }
                return;
            }
            if (copy) {
                seedRecords(hdid, copy.data);
            } else {
                resetSavedCopyState();
            }
            setCopyReadFor(hdid);
            loadedFor = hdid;
            void recordCache.removeOutdated();
        }
        const due = dueKeys(hdid);
        if (due.length === 0) {
            running = false;
            return;
        }
        // back from the background, the access token may be out of date
        await refreshTokenIfDue();
        if (ended()) {
            return;
        }
        useConnectivityStore.getState().setSyncing(true);
        // a retry of something that failed is quiet: it isn't news, and it would otherwise flash on every launch
        if (due.some((key) => datasetFailedAt(key) === undefined)) {
            useConnectivityStore.setState({ syncPill: true });
            // a run straight after another: the last one's timer would hide this pill early, and outlive `stop`
            clearTimeout(pillTimer);
            pillTimer = setTimeout(
                () => useConnectivityStore.setState({ syncPill: false }),
                PILL_MS
            );
        }
        const finished = await Promise.race([
            syncEverything(hdid).then(() => true),
            new Promise<false>((resolve) => {
                quietTimer = setTimeout(() => resolve(false), QUIET_MAX_MS);
            }),
        ]);
        if (ended()) {
            return;
        }
        clearTimeout(quietTimer);
        const live = selectIsLive(useConnectivityStore.getState());
        // Too slow: the next launch finishes the job, and what comes back meanwhile still counts
        if (!finished) {
            gaveUp = true;
        }
        // Cut off by losing the connection: says nothing about the data APIs, so tries when it is back
        else if (!live) {
            clearDatasetFailures();
        } else if (
            allKeys(hdid).some((key) => datasetFailedAt(key) !== undefined)
        ) {
            nextAttemptAt = Date.now() + RETRY_FAILED_MS;
        }
        running = false;
        // this change also saves the copy
        useConnectivityStore.getState().setSyncing(false);
    };

    const check = () => {
        const { essentialDataLoaded, user } = useUserStore.getState();
        if (!useAuthStore.getState().isAuthenticated) {
            // whatever was running for that login stops at its next step, or ends as cancelled
            clearTimeout(pillTimer);
            clearTimeout(quietTimer);
            running = false;
            // each change calls this again straight away, so only make one that is still needed
            if (useConnectivityStore.getState().syncPill) {
                useConnectivityStore.setState({ syncPill: false });
            }
            if (useConnectivityStore.getState().syncing) {
                useConnectivityStore.getState().setSyncing(false);
            }
            loadedFor = undefined;
            gaveUp = false;
            nextAttemptAt = 0;
            copyDeclines = 0;
            copyDeclined = false;
            resetSavedCopyState();
            return;
        }
        const lock = useAppLockStore.getState();
        if (
            running ||
            gaveUp ||
            copyDeclined ||
            // a prompt can't open from there, and would count as turned down
            AppState.currentState === "background" ||
            Date.now() < nextAttemptAt ||
            !user.hdid ||
            !essentialDataLoaded ||
            !lock.enabled ||
            lock.locked ||
            !isFullyRegisteredUser() ||
            !selectIsLive(useConnectivityStore.getState())
        ) {
            return;
        }
        void run(user.hdid);
    };

    const unsubscribes = [
        useAuthStore.subscribe(check),
        useUserStore.subscribe(check),
        useAppLockStore.subscribe(check),
        useConnectivityStore.subscribe(check),
    ];
    const foreground = AppState.addEventListener("change", (state) => {
        if (state === "active") {
            check();
        }
    });
    // No timer: what turns old while the app stays open waits for the next launch, return to the foreground, unlock,
    // login or connection, or for the user's own pull to refresh or Security page resync (owner, 2026-11-16).
    check();
    return () => {
        clearTimeout(pillTimer);
        clearTimeout(quietTimer);
        foreground.remove();
        unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
}
