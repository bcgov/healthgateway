import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { AppState, type AppStateStatus } from "react-native";

import { ActionType } from "@/constants/actionType";
import { EntryType } from "@/constants/entryType";
import { ErrorSourceType, ErrorType } from "@/constants/errorType";
import { ResultType } from "@/constants/resultType";
import { LoadStatus } from "@/models/datasetState";
import { services } from "@/services/container";
import { COPY_DECLINED, recordCache } from "@/services/recordCache";
import { useAppLockStore } from "@/stores/appLock.store";
import { useAuthStore } from "@/stores/auth.store";
import { useConfigStore } from "@/stores/config.store";
import { useConnectivityStore } from "@/stores/connectivity.store";
import { useDependentStore } from "@/stores/dependent.store";
import { useErrorStore } from "@/stores/error.store";
import {
    type CachedDataset,
    cachedDatasets,
    clearAllDatasets,
    clearDataset,
    pullDatasets,
    pullDependents,
    resyncAllDatasets,
    resyncDataset,
    startFirstRecordSync,
} from "@/stores/firstRecordSync";
import { useImmunizationStore } from "@/stores/immunization.store";
import { useLabResultStore } from "@/stores/labResult.store";
import { buildSnapshot } from "@/stores/localSession";
import {
    datasetFailedAt,
    datasetKey,
    datasetRefreshedAt,
    getCopyReadFor,
    resetSavedCopyState,
    retryCopyRead,
    subscribeSavedTimes,
} from "@/stores/savedCopyState";
import { useUserStore } from "@/stores/user.store";
import {
    configFixture,
    fakeAuth,
    immunizationResultFixture,
    laboratoryOrdersFixture,
    requestResult,
    resetStores,
    signInRegistered,
} from "@/test/fixtures";
import { ConfigUtil } from "@/utils/configUtil";

const connectivity = () => useConnectivityStore.getState();
const flush = () => new Promise((resolve) => setImmediate(resolve));

const key = (name: string) =>
    datasetKey(useUserStore.getState().user.hdid, name);
const noDependentsOrComments = () =>
    useConfigStore.setState({
        config: {
            ...configFixture,
            webClient: {
                ...configFixture.webClient,
                featureToggleConfiguration: {
                    ...configFixture.webClient.featureToggleConfiguration,
                    dependents: { enabled: false },
                    timeline: { comment: false },
                },
            },
        } as never,
    });
/** `webClient.mobile.cache` on top of whatever configuration is loaded. */
const withMobileCache = (cache: {
    default?: number;
    services?: Record<string, number>;
}) => {
    const config = useConfigStore.getState().config ?? configFixture;
    useConfigStore.setState({
        config: {
            ...config,
            webClient: { ...config.webClient, mobile: { cache } },
        },
    });
};
const HOUR = 60 * 60 * 1000;
/** Real timers: lets a store's short PHSA re-query run. */
const waitFor = async (done: () => boolean) => {
    for (let i = 0; i < 100 && !done(); i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
    }
};
/** PHSA's "refresh in progress" answer, asking again after `retryin`. */
const labsRefreshing = (retryin: number) =>
    requestResult({ loaded: false, queued: false, retryin, orders: [] }, 2, {
        errorCode: "x",
        traceId: "t",
        actionCode: ActionType.Refresh,
    });
const labsLoaded = () =>
    requestResult({
        loaded: true,
        queued: false,
        retryin: 0,
        orders: laboratoryOrdersFixture(),
    });
const onlyDatasets = (...types: EntryType[]) =>
    jest
        .spyOn(ConfigUtil, "isDatasetEnabled")
        .mockImplementation((t) => types.includes(t));

describe("first record sync", () => {
    let stop: () => void;
    let immunizations: jest.SpiedFunction<
        typeof services.immunization.getPatientImmunizations
    >;

    const start = async () => {
        stop = startFirstRecordSync();
        await flush();
    };

    beforeEach(() => {
        services.initialize(configFixture, fakeAuth());
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        signInRegistered();
        useAppLockStore.setState({ enabled: true, locked: false });
        jest.spyOn(recordCache, "load").mockResolvedValue(undefined);
        jest.spyOn(recordCache, "save").mockResolvedValue(true);
        immunizations = jest
            .spyOn(services.immunization, "getPatientImmunizations")
            .mockRejectedValue(new Error("not now"));
    });

    afterEach(() => {
        stop?.();
        jest.useRealTimers();
        resetSavedCopyState();
        jest.restoreAllMocks();
        useConnectivityStore.setState({
            isOnline: true,
            serviceUnavailable: false,
            syncing: false,
            syncPill: false,
            sessionStatus: "live",
        });
        useAppLockStore.setState({ enabled: false, locked: false });
        resetStores();
    });

    it("runs without a finished copy, quiet until it ends", async () => {
        let finish: (error: Error) => void = () => undefined;
        immunizations.mockReturnValue(
            new Promise((_, reject) => (finish = reject)) as never
        );
        await start();
        expect(immunizations).toHaveBeenCalledTimes(1);
        expect(connectivity().syncing).toBe(true);
        finish(new Error("not now"));
        await flush();
        await flush();
        expect(connectivity().syncing).toBe(false);
    });

    it("only flashes the pill, however long the sync takes", async () => {
        immunizations.mockReturnValue(new Promise(() => undefined) as never);
        await start();
        expect(connectivity().syncPill).toBe(true);
        await new Promise((resolve) => setTimeout(resolve, 1300));
        expect(connectivity().syncPill).toBe(false);
        expect(connectivity().syncing).toBe(true);
    });

    const savedImmunizationsRefreshed = (refreshedAt: number) =>
        jest.spyOn(recordCache, "load").mockResolvedValue({
            version: 2,
            savedAt: 1,
            hdid: "h",
            data: {
                datasets: {},
                refreshed: { [key("immunization")]: refreshedAt },
            },
        });

    it("does not fetch while a data API is younger than its configured lifetime", async () => {
        noDependentsOrComments();
        withMobileCache({ services: { Immunization: 21600 } });
        onlyDatasets(EntryType.Immunization);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        savedImmunizationsRefreshed(Date.now() - 6 * HOUR + 60 * 1000);
        await start();
        expect(immunizations).not.toHaveBeenCalled();
        expect(connectivity().syncing).toBe(false);
    });

    it("fetches again once a data API reaches its configured lifetime", async () => {
        withMobileCache({ services: { Immunization: 21600 } });
        savedImmunizationsRefreshed(Date.now() - 6 * HOUR);
        await start();
        expect(immunizations).toHaveBeenCalledTimes(1);
    });

    it("gives a data API with no entry of its own the default, then the embedded 30 minutes", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.Immunization);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        withMobileCache({ default: 2 * HOUR, services: { Medication: 60 } });
        savedImmunizationsRefreshed(Date.now() - HOUR);
        await start();
        expect(immunizations).not.toHaveBeenCalled();
        stop();

        resetSavedCopyState();
        withMobileCache({});
        savedImmunizationsRefreshed(Date.now() - 31 * 60 * 1000);
        await start();
        expect(immunizations).toHaveBeenCalledTimes(1);
    });

    it("opens the saved records on launch, ready without fetching", async () => {
        const hdid = useUserStore.getState().user.hdid;
        noDependentsOrComments();
        onlyDatasets(EntryType.Immunization);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(recordCache, "load").mockResolvedValue({
            version: 1,
            savedAt: 1,
            hdid,
            data: {
                refreshed: { [key("immunization")]: Date.now() },
                datasets: {
                    immunization: {
                        data: [{ id: "saved" }],
                        recommendations: [],
                        status: LoadStatus.LOADED,
                        statusMessage: "",
                    },
                },
            },
        });
        await start();
        expect(useImmunizationStore.getState().states[hdid]?.data).toEqual([
            { id: "saved" },
        ]);
        expect(immunizations).not.toHaveBeenCalled();
    });

    it("a real refresh in which everything came back records its time", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.Immunization);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(true);
        immunizations.mockResolvedValue(immunizationResultFixture);
        const patient = jest
            .spyOn(services.patientData, "getPatientData")
            .mockResolvedValue({ items: [] });
        const before = Date.now();
        await start();
        await flush();
        expect(immunizations).toHaveBeenCalledTimes(1);
        expect(patient).toHaveBeenCalledTimes(1);
        expect(datasetRefreshedAt(key("immunization"))).toBeGreaterThanOrEqual(
            before
        );
        expect(datasetRefreshedAt(key("patientData"))).toBeGreaterThanOrEqual(
            before
        );
    });

    it("fetches a dependent's immunizations through the dependent call, and none for one added less than the delay ago", async () => {
        const hdid = useUserStore.getState().user.hdid;
        const aDependent = (ownerId: string, hoursAgo: number) => ({
            ownerId,
            creationDateTime: new Date(
                Date.now() - hoursAgo * HOUR
            ).toISOString(),
            dependentInformation: {
                hdid: ownerId,
                firstname: "Sam",
                lastname: "T",
                PHN: ownerId,
                dateOfBirth: "2020-01-01",
            },
        });
        onlyDatasets(EntryType.Immunization);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(
            useDependentStore.getState(),
            "retrieveDependents"
        ).mockImplementation(async () => {
            useDependentStore.setState({
                status: LoadStatus.LOADED,
                dependents: [
                    aDependent("D-NEW", 1),
                    aDependent("D-OLD", 25),
                ] as never,
            });
        });
        immunizations.mockResolvedValue(immunizationResultFixture);
        const dependentImmunizations = jest
            .spyOn(services.immunization, "getDependentImmunizations")
            .mockResolvedValue(immunizationResultFixture);
        await start();
        await flush();
        await flush();
        expect(dependentImmunizations).toHaveBeenCalledTimes(1);
        expect(dependentImmunizations).toHaveBeenCalledWith("D-OLD");
        expect(immunizations).toHaveBeenCalledTimes(1);
        expect(immunizations).toHaveBeenCalledWith(hdid);
        const names = cachedDatasets(hdid)
            .filter((d) => d.name === "immunization")
            .map((d) => d.person);
        expect(names).toContain("D-OLD");
        expect(names).not.toContain("D-NEW");
    });

    it("starts a dependent's immunizations without waiting for their slow lab results, and the next dependent only after both", async () => {
        const aDependent = (ownerId: string) => ({
            ownerId,
            creationDateTime: new Date(Date.now() - 25 * HOUR).toISOString(),
            dependentInformation: {
                hdid: ownerId,
                firstname: "Sam",
                lastname: "T",
                PHN: ownerId,
                dateOfBirth: "2020-01-01",
            },
        });
        onlyDatasets(EntryType.Immunization, EntryType.LabResult);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(
            useDependentStore.getState(),
            "retrieveDependents"
        ).mockImplementation(async () => {
            useDependentStore.setState({
                status: LoadStatus.LOADED,
                dependents: [aDependent("D-A"), aDependent("D-B")] as never,
            });
        });
        immunizations.mockResolvedValue(immunizationResultFixture);
        // lab results that never finish, as when PHSA keeps refreshing them
        jest.spyOn(services.laboratory, "getLaboratoryOrders").mockReturnValue(
            new Promise(() => undefined) as never
        );
        const dependentImmunizations = jest
            .spyOn(services.immunization, "getDependentImmunizations")
            .mockResolvedValue(immunizationResultFixture);
        await start();
        await flush();
        await flush();
        expect(dependentImmunizations).toHaveBeenCalledWith("D-A");
        expect(dependentImmunizations).not.toHaveBeenCalledWith("D-B");
    });

    it("a fetch that finished without records does not count", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.HealthVisit);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(
            services.encounter,
            "getPatientEncounters"
        ).mockResolvedValue({ resultStatus: 0, resourcePayload: [] } as never);
        await start();
        await flush();
        expect(connectivity().syncing).toBe(false);
        expect(datasetRefreshedAt(key("healthVisit"))).toBeUndefined();
        expect(datasetFailedAt(key("healthVisit"))).toBeDefined();
    });

    it("protected medications count: only the user's word can open them", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.Medication);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(
            services.medication,
            "getPatientMedicationStatements"
        ).mockResolvedValue({
            resultStatus: ResultType.ActionRequired,
            resultError: { actionCode: ActionType.Protected },
            resourcePayload: [],
        } as never);
        await start();
        await flush();
        expect(datasetRefreshedAt(key("medication"))).toBeDefined();
    });

    it("does not open a saved copy for a login that ended while reading it", async () => {
        const hdid = useUserStore.getState().user.hdid;
        let answer: (copy: never) => void = () => undefined;
        jest.spyOn(recordCache, "load").mockReturnValue(
            new Promise((resolve) => {
                answer = resolve;
            })
        );
        await start();
        useAuthStore.getState().clearStorage();
        answer({
            version: 1,
            savedAt: 1,
            hdid,
            data: {
                refreshed: {},
                datasets: {
                    immunization: {
                        data: [{ id: "saved" }],
                        status: LoadStatus.LOADED,
                    },
                },
            },
        } as never);
        await flush();
        expect(useImmunizationStore.getState().states[hdid]).toBeUndefined();
    });

    it.each([
        ["while the pill shows", true],
        ["after the pill has gone", false],
    ])("logging out mid-sync stops it, %s", async (_, pill) => {
        immunizations.mockReturnValue(new Promise(() => undefined) as never);
        await start();
        expect(connectivity().syncing).toBe(true);
        useConnectivityStore.setState({ syncPill: pill });
        useAuthStore.getState().clearStorage();
        expect(connectivity().syncing).toBe(false);
        expect(connectivity().syncPill).toBe(false);
    });

    it("a refresh in which something failed does not count, and tries again later", async () => {
        await start();
        await flush();
        await flush();
        expect(connectivity().syncing).toBe(false);
        expect(datasetRefreshedAt(key("immunization"))).toBeUndefined();
        expect(immunizations).toHaveBeenCalledTimes(1);
        // nothing changes for five minutes, whatever else happens
        useConnectivityStore.setState({ syncRequests: 9 });
        await flush();
        expect(immunizations).toHaveBeenCalledTimes(1);
        const now = Date.now();
        jest.spyOn(Date, "now").mockReturnValue(now + 5 * 60 * 1000 + 1);
        useConnectivityStore.setState({ syncRequests: 10 });
        await flush();
        expect(immunizations).toHaveBeenCalledTimes(2);
    });

    describe("while PHSA refreshes lab results", () => {
        const QUIET_MAX_MS = 180000;
        let labs: jest.SpiedFunction<
            typeof services.laboratory.getLaboratoryOrders
        >;

        beforeEach(() => {
            noDependentsOrComments();
            onlyDatasets(EntryType.LabResult);
            jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
            labs = jest.spyOn(services.laboratory, "getLaboratoryOrders");
        });

        it("counts them when they arrive, not as a failed sync", async () => {
            labs.mockResolvedValueOnce(
                labsRefreshing(20)
            ).mockResolvedValueOnce(labsLoaded());
            await start();
            await flush();
            expect(connectivity().syncing).toBe(true);
            expect(datasetFailedAt(key("labResult"))).toBeUndefined();
            await waitFor(() => !connectivity().syncing);
            expect(labs).toHaveBeenCalledTimes(2);
            expect(datasetRefreshedAt(key("labResult"))).toBeDefined();
            expect(datasetFailedAt(key("labResult"))).toBeUndefined();
        });

        it("past the longest wait, records nothing yet, then their time when they arrive", async () => {
            jest.useFakeTimers();
            labs.mockResolvedValueOnce(labsRefreshing(100000))
                .mockResolvedValueOnce(labsRefreshing(100000))
                .mockResolvedValueOnce(labsLoaded());
            const hdid = useUserStore.getState().user.hdid;
            let pulled = false;
            void pullDatasets(hdid, ["labResult"]).then(() => (pulled = true));
            await jest.advanceTimersByTimeAsync(QUIET_MAX_MS);
            expect(pulled).toBe(true);
            expect(labs).toHaveBeenCalledTimes(2);
            expect(datasetFailedAt(key("labResult"))).toBeUndefined();
            expect(datasetRefreshedAt(key("labResult"))).toBeUndefined();
            await jest.advanceTimersByTimeAsync(20000);
            expect(labs).toHaveBeenCalledTimes(3);
            expect(datasetRefreshedAt(key("labResult"))).toBeDefined();
            expect(datasetFailedAt(key("labResult"))).toBeUndefined();
        });

        it("two pulls past the longest wait record its outcome once, when it comes", async () => {
            jest.useFakeTimers();
            labs.mockResolvedValueOnce(labsRefreshing(100000))
                .mockResolvedValueOnce(labsRefreshing(100000))
                .mockResolvedValueOnce(labsLoaded());
            const hdid = useUserStore.getState().user.hdid;
            void pullDatasets(hdid, ["labResult"]);
            void pullDatasets(hdid, ["labResult"]);
            await jest.advanceTimersByTimeAsync(QUIET_MAX_MS);
            expect(datasetRefreshedAt(key("labResult"))).toBeUndefined();
            let recorded = 0;
            const unsubscribe = subscribeSavedTimes(() => (recorded += 1));
            await jest.advanceTimersByTimeAsync(20000);
            unsubscribe();
            // the second pull joined the first one's fetch
            expect(labs).toHaveBeenCalledTimes(3);
            expect(datasetRefreshedAt(key("labResult"))).toBeDefined();
            expect(recorded).toBe(1);
        });

        it("records the failure when PHSA's refresh ends in an error", async () => {
            labs.mockResolvedValueOnce(
                labsRefreshing(20)
            ).mockResolvedValueOnce(
                requestResult(
                    { loaded: false, queued: false, retryin: 0, orders: [] },
                    0,
                    { errorCode: "E", traceId: "t", resultMessage: "bad" }
                )
            );
            await pullDatasets(useUserStore.getState().user.hdid, [
                "labResult",
            ]);
            expect(labs).toHaveBeenCalledTimes(2);
            expect(datasetFailedAt(key("labResult"))).toBeDefined();
            expect(datasetRefreshedAt(key("labResult"))).toBeUndefined();
        });

        it("isn't due while the store is still asking: a check doesn't start it over", async () => {
            labs.mockResolvedValue(labsRefreshing(60000));
            const hdid = useUserStore.getState().user.hdid;
            await useLabResultStore.getState().retrieveLabResults(hdid);
            await start();
            await flush();
            expect(labs).toHaveBeenCalledTimes(1);
            expect(connectivity().syncing).toBe(false);
        });

        it("logging out during a re-query records nothing, and nothing asks again", async () => {
            labs.mockResolvedValueOnce(
                labsRefreshing(20)
            ).mockResolvedValueOnce(labsLoaded());
            const labKey = key("labResult");
            const pulled = pullDatasets(useUserStore.getState().user.hdid, [
                "labResult",
            ]);
            await flush();
            expect(labs).toHaveBeenCalledTimes(1);
            useAuthStore.getState().clearStorage();
            await pulled;
            await new Promise((resolve) => setTimeout(resolve, 50));
            expect(labs).toHaveBeenCalledTimes(1);
            expect(datasetFailedAt(labKey)).toBeUndefined();
            expect(datasetRefreshedAt(labKey)).toBeUndefined();
        });
    });

    describe("when it checks what is due", () => {
        let appStateListeners: ((state: AppStateStatus) => void)[];

        beforeEach(() => {
            appStateListeners = [];
            jest.spyOn(AppState, "addEventListener").mockImplementation(
                (_type, listener) => {
                    appStateListeners.push(listener);
                    return { remove: jest.fn() };
                }
            );
            noDependentsOrComments();
            onlyDatasets(EntryType.Immunization);
            jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
            withMobileCache({ services: { Immunization: 21600 } });
            immunizations.mockResolvedValue(immunizationResultFixture);
        });

        it("a configured lifetime of zero is raised to five minutes: one sync, not one after another", async () => {
            withMobileCache({ services: { Immunization: 0 } });
            await start();
            await flush();
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(1);
            // the sync's own status changes (syncing on and off) must not start another
            useConnectivityStore.getState().setSyncing(true);
            useConnectivityStore.getState().setSyncing(false);
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(1);
        });

        it("sets no timer: an open app doesn't check on its own", async () => {
            const interval = jest.spyOn(global, "setInterval");
            await start();
            expect(interval).not.toHaveBeenCalled();
        });

        it("refreshes what turned old once the app is back in the foreground", async () => {
            await start();
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(1);
            const now = Date.now();
            jest.spyOn(Date, "now").mockReturnValue(now + 6 * HOUR);
            appStateListeners.forEach((listener) => listener("background"));
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(1);
            appStateListeners.forEach((listener) => listener("active"));
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(2);
        });

        it("a run straight after another keeps its own pill for its whole time", async () => {
            await start();
            await flush();
            const now = Date.now();
            await new Promise((resolve) => setTimeout(resolve, 600));
            jest.spyOn(Date, "now").mockReturnValue(now + 6 * HOUR);
            appStateListeners.forEach((listener) => listener("background"));
            appStateListeners.forEach((listener) => listener("active"));
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(2);
            // past the first run's pill, not the second's
            await new Promise((resolve) => setTimeout(resolve, 700));
            expect(connectivity().syncPill).toBe(true);
        });
    });

    it("refreshes only the data API that is due", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.Immunization, EntryType.Note);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        immunizations.mockResolvedValue(immunizationResultFixture);
        const notes = jest.spyOn(services.userNote, "getNotes");
        jest.spyOn(recordCache, "load").mockResolvedValue({
            version: 2,
            savedAt: 1,
            hdid: "h",
            data: {
                datasets: {},
                refreshed: { [key("notes")]: Date.now() - 60 * 1000 },
            },
        });
        await start();
        await flush();
        expect(immunizations).toHaveBeenCalledTimes(1);
        expect(notes).not.toHaveBeenCalled();
    });

    it("a failed data API keeps its saved records and doesn't touch the others", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.Immunization, EntryType.Note);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(services.userNote, "getNotes").mockResolvedValue({
            resultStatus: ResultType.Success,
            resourcePayload: [],
        } as never);
        const hdid = useUserStore.getState().user.hdid;
        jest.spyOn(recordCache, "load").mockResolvedValue({
            version: 2,
            savedAt: 1,
            hdid,
            data: {
                refreshed: {},
                datasets: {
                    immunization: {
                        data: [{ id: "saved" }],
                        recommendations: [],
                        status: LoadStatus.LOADED,
                        statusMessage: "",
                    },
                },
            },
        });
        await start();
        await flush();
        await flush();
        expect(datasetFailedAt(key("immunization"))).toBeDefined();
        expect(datasetRefreshedAt(key("notes"))).toBeDefined();
        const saved = buildSnapshot(hdid).datasets.immunization as {
            data: { id: string }[];
        };
        expect(saved.data).toEqual([{ id: "saved" }]);
        expect(useImmunizationStore.getState().states[hdid]?.data).toEqual([
            { id: "saved" },
        ]);
    });

    it("a saved failure stays quiet and isn't retried straight away after a restart", async () => {
        noDependentsOrComments();
        onlyDatasets(EntryType.Immunization);
        jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        jest.spyOn(recordCache, "load").mockResolvedValue({
            version: 2,
            savedAt: 1,
            hdid: "h",
            data: {
                datasets: {},
                failed: { [key("immunization")]: Date.now() - 60 * 1000 },
            },
        });
        await start();
        expect(immunizations).not.toHaveBeenCalled();
        expect(connectivity().syncPill).toBe(false);
    });

    describe("on the Security page", () => {
        const dataset = () =>
            cachedDatasets(useUserStore.getState().user.hdid).find(
                (d) => d.name === "immunization"
            ) as CachedDataset;
        const only = () => {
            noDependentsOrComments();
            onlyDatasets(EntryType.Immunization);
            jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
            immunizations.mockResolvedValue(immunizationResultFixture);
        };

        it("resync fetches a current data API anyway", async () => {
            only();
            await start();
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(1);
            await resyncDataset(useUserStore.getState().user.hdid, dataset());
            expect(immunizations).toHaveBeenCalledTimes(2);
            expect(connectivity().syncing).toBe(false);
        });

        it("resync fetches a dependent's immunizations through the dependent call", async () => {
            const hdid = useUserStore.getState().user.hdid;
            const dependentImmunizations = jest
                .spyOn(services.immunization, "getDependentImmunizations")
                .mockResolvedValue(immunizationResultFixture);
            await resyncDataset(hdid, {
                key: datasetKey("D1", "immunization"),
                person: "D1",
                name: "immunization",
            });
            expect(dependentImmunizations).toHaveBeenCalledWith("D1");
            expect(immunizations).not.toHaveBeenCalled();
        });

        it("clear removes the records and the time, and it stays cleared", async () => {
            only();
            await start();
            await flush();
            const hdid = useUserStore.getState().user.hdid;
            clearDataset(dataset());
            expect(
                useImmunizationStore.getState().states[hdid]
            ).toBeUndefined();
            expect(datasetRefreshedAt(dataset().key)).toBeUndefined();
            expect(buildSnapshot(hdid).datasets.immunization).toBeUndefined();
            useConnectivityStore.setState({ syncRequests: 3 });
            await flush();
            expect(immunizations).toHaveBeenCalledTimes(1);
            await resyncAllDatasets(hdid);
            expect(immunizations).toHaveBeenCalledTimes(2);
            expect(datasetRefreshedAt(dataset().key)).toBeDefined();
        });

        it("clear all removes only this person's saved copy", async () => {
            only();
            const removeFor = jest
                .spyOn(recordCache, "removeFor")
                .mockResolvedValue();
            const removeEveryone = jest
                .spyOn(recordCache, "remove")
                .mockResolvedValue();
            await start();
            await flush();
            const hdid = useUserStore.getState().user.hdid;
            await clearAllDatasets(hdid);
            expect(removeFor).toHaveBeenCalledWith(hdid);
            expect(removeEveryone).not.toHaveBeenCalled();
            expect(datasetRefreshedAt(dataset().key)).toBeUndefined();
        });
    });

    it("logging out keeps the saved copy, and a login only tidies copies from another version", async () => {
        const removeOutdated = jest
            .spyOn(recordCache, "removeOutdated")
            .mockResolvedValue();
        const remove = jest.spyOn(recordCache, "remove").mockResolvedValue();
        const removeFor = jest
            .spyOn(recordCache, "removeFor")
            .mockResolvedValue();
        await start();
        await flush();
        expect(removeOutdated).toHaveBeenCalledWith();
        await useAuthStore.getState().signOut();
        expect(remove).not.toHaveBeenCalled();
        expect(removeFor).not.toHaveBeenCalled();
    });

    describe("pull to refresh", () => {
        const immunizationKey = () => key("immunization");

        beforeEach(() => {
            noDependentsOrComments();
            onlyDatasets(EntryType.Immunization);
            jest.spyOn(ConfigUtil, "isServiceEnabled").mockReturnValue(false);
        });

        it("records each data API's time when its own fetch ends, however recent its last one", async () => {
            immunizations.mockResolvedValue(immunizationResultFixture);
            const hdid = useUserStore.getState().user.hdid;
            await pullDatasets(hdid, ["immunization"]);
            expect(immunizations).toHaveBeenCalledTimes(1);
            const first = datasetRefreshedAt(immunizationKey());
            expect(first).toBeDefined();
            await pullDatasets(hdid, ["immunization"]);
            expect(immunizations).toHaveBeenCalledTimes(2);
            expect(
                datasetRefreshedAt(immunizationKey())
            ).toBeGreaterThanOrEqual(first);
            expect(datasetFailedAt(immunizationKey())).toBeUndefined();
        });

        it("records a failure, keeping the last good time", async () => {
            const hdid = useUserStore.getState().user.hdid;
            immunizations.mockResolvedValue(immunizationResultFixture);
            await pullDatasets(hdid, ["immunization"]);
            const good = datasetRefreshedAt(immunizationKey());
            immunizations.mockRejectedValue(new Error("down"));
            await pullDatasets(hdid, ["immunization"]);
            expect(datasetFailedAt(immunizationKey())).toBeDefined();
            expect(datasetRefreshedAt(immunizationKey())).toBe(good);
        });

        it("records nothing without device security: there is no saved copy", async () => {
            useAppLockStore.setState({ enabled: false });
            immunizations.mockResolvedValue(immunizationResultFixture);
            await pullDatasets(useUserStore.getState().user.hdid, [
                "immunization",
            ]);
            expect(immunizations).not.toHaveBeenCalled();
            expect(datasetRefreshedAt(immunizationKey())).toBeUndefined();
        });

        it("records the dependents list after the Dependents pull", async () => {
            const hdid = useUserStore.getState().user.hdid;
            jest.spyOn(
                useDependentStore.getState(),
                "retrieveDependents"
            ).mockImplementation(async () => {
                useDependentStore.setState({
                    status: LoadStatus.LOADED,
                    dependents: [],
                });
            });
            await pullDependents(hdid);
            expect(
                datasetRefreshedAt(datasetKey(hdid, "dependents"))
            ).toBeDefined();
        });

        it("records a dependent's lab results when PHSA finishes refreshing them, without holding the pull", async () => {
            const hdid = useUserStore.getState().user.hdid;
            jest.spyOn(
                useDependentStore.getState(),
                "retrieveDependents"
            ).mockImplementation(async () => {
                useDependentStore.setState({
                    status: LoadStatus.LOADED,
                    dependents: [{ ownerId: "D1" }] as never,
                });
            });
            useLabResultStore.setState({
                states: {
                    D1: {
                        data: [],
                        status: LoadStatus.LOADED,
                        statusMessage: "",
                        error: undefined,
                        queued: false,
                    },
                },
            });
            jest.spyOn(services.laboratory, "getLaboratoryOrders")
                .mockResolvedValueOnce(labsRefreshing(20))
                .mockResolvedValueOnce(labsLoaded());
            await pullDependents(hdid);
            const labKey = datasetKey("D1", "labResult");
            expect(
                datasetRefreshedAt(datasetKey(hdid, "dependents"))
            ).toBeDefined();
            expect(datasetRefreshedAt(labKey)).toBeUndefined();
            expect(datasetFailedAt(labKey)).toBeUndefined();
            await waitFor(() => datasetRefreshedAt(labKey) !== undefined);
            expect(datasetRefreshedAt(labKey)).toBeDefined();
            expect(datasetFailedAt(labKey)).toBeUndefined();
        });

        it("records the dependents list as failed when it could not be fetched", async () => {
            const hdid = useUserStore.getState().user.hdid;
            jest.spyOn(
                useDependentStore.getState(),
                "retrieveDependents"
            ).mockRejectedValue(new Error("down"));
            await expect(pullDependents(hdid)).rejects.toThrow("down");
            expect(
                datasetFailedAt(datasetKey(hdid, "dependents"))
            ).toBeDefined();
        });
    });

    describe("when the prompt to read the copy is turned down", () => {
        const decline = () =>
            jest.spyOn(recordCache, "load").mockResolvedValue(COPY_DECLINED);

        it("fetches nothing for the copy, and marks nothing read, so nothing overwrites it", async () => {
            const load = decline();
            await start();
            await flush();
            expect(load).toHaveBeenCalledTimes(1);
            expect(immunizations).not.toHaveBeenCalled();
            expect(getCopyReadFor()).toBeUndefined();
            expect(connectivity().syncing).toBe(false);
        });

        it("doesn't ask again on its own", async () => {
            const load = decline();
            await start();
            useConnectivityStore.setState({ syncRequests: 2 });
            await flush();
            expect(load).toHaveBeenCalledTimes(1);
        });

        it("the first save asks again, and passing carries on as usual", async () => {
            const load = decline();
            await start();
            load.mockResolvedValue(undefined);
            retryCopyRead();
            await flush();
            expect(load).toHaveBeenCalledTimes(2);
            expect(getCopyReadFor()).toBe(useUserStore.getState().user.hdid);
            expect(immunizations).toHaveBeenCalledTimes(1);
        });

        it("turned down twice, it stops for this login", async () => {
            const load = decline();
            await start();
            retryCopyRead();
            await flush();
            expect(load).toHaveBeenCalledTimes(2);
            retryCopyRead();
            useConnectivityStore.setState({ syncRequests: 2 });
            await flush();
            expect(load).toHaveBeenCalledTimes(2);
            expect(immunizations).not.toHaveBeenCalled();
        });

        it("the next login asks afresh", async () => {
            const load = decline();
            await start();
            retryCopyRead();
            await flush();
            useAuthStore.getState().clearStorage();
            load.mockClear();
            signInRegistered();
            await flush();
            expect(load).toHaveBeenCalledTimes(1);
        });
    });

    it("needs device security: nothing would be saved without it", async () => {
        useAppLockStore.setState({ enabled: false });
        await start();
        expect(immunizations).not.toHaveBeenCalled();
    });

    it("waits for a working connection, then runs", async () => {
        useConnectivityStore.setState({ isOnline: false });
        await start();
        expect(immunizations).not.toHaveBeenCalled();
        useConnectivityStore.setState({ isOnline: true });
        await flush();
        expect(immunizations).toHaveBeenCalledTimes(1);
    });

    it("runs once per login", async () => {
        await start();
        await flush();
        useConnectivityStore.setState({ syncRequests: 5 });
        await flush();
        expect(immunizations).toHaveBeenCalledTimes(1);
    });

    it("keeps the first sync's retrieval failures off the page", () => {
        useConnectivityStore.setState({ syncing: true });
        const errors = useErrorStore.getState();
        errors.addError(ErrorType.Retrieve, ErrorSourceType.User);
        errors.setTooManyRequestsWarning("page");
        expect(useErrorStore.getState().errors).toHaveLength(0);
        expect(useErrorStore.getState().tooManyRequestsWarning).toBeUndefined();
    });

    it("still shows a failure the user caused", () => {
        useConnectivityStore.setState({ syncing: true });
        useErrorStore
            .getState()
            .addError(ErrorType.Update, ErrorSourceType.User);
        expect(useErrorStore.getState().errors).toHaveLength(1);
    });

    it("the saved copy holds dependents and what loaded for them", () => {
        const dependent = { ownerId: "D1" };
        useDependentStore.setState({
            dependents: [dependent] as never,
            status: LoadStatus.LOADED,
        });
        useImmunizationStore.setState({
            states: {
                D1: { status: LoadStatus.LOADED, data: [{ id: "i" }] },
            } as never,
        });
        const snapshot = buildSnapshot("SELF");
        expect(snapshot.dependents).toEqual([dependent]);
        expect(snapshot.dependentDatasets?.D1).toHaveProperty("immunization");
    });
});

describe("signed out", () => {
    it("does nothing", async () => {
        useAuthStore.setState({ isAuthenticated: false });
        const load = jest.spyOn(recordCache, "load");
        const stop = startFirstRecordSync();
        await flush();
        expect(load).not.toHaveBeenCalled();
        stop();
        jest.restoreAllMocks();
    });
});
