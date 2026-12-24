import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { LoadStatus } from "@/models/datasetState";
import type { UnsealResult } from "@/services/auth/authService";
import { services } from "@/services/container";
import { recordCache } from "@/services/recordCache";
import { vault } from "@/services/vault";
import { useAppLockStore } from "@/stores/appLock.store";
import {
    refreshTokenIfDue,
    sealSession,
    signOutFromLock,
    useAuthStore,
} from "@/stores/auth.store";
import { useConnectivityStore } from "@/stores/connectivity.store";
import { useDependentStore } from "@/stores/dependent.store";
import { useImmunizationStore } from "@/stores/immunization.store";
import {
    beginRelogin,
    buildSnapshot,
    prepareLocalSession,
    restoreLocalSession,
    startRecordCacheSync,
    unsealSession,
} from "@/stores/localSession";
import { useMedicationStore } from "@/stores/medication.store";
import { useNoteStore } from "@/stores/note.store";
import {
    datasetKey,
    datasetRefreshedAt,
    getFailedTimes,
    getRefreshedTimes,
    markDatasetFailed,
    markDatasetRefreshed,
    resetSavedCopyState,
    setCopyReadFor,
    setCopyReadRetry,
    setLastCopy,
} from "@/stores/savedCopyState";
import { recoverSession } from "@/stores/sessionRecovery";
import { useUserStore } from "@/stores/user.store";
import { configFixture, fakeAuth, resetStores } from "@/test/fixtures";

jest.mock("expo-secure-store", () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(async () => undefined),
    deleteItemAsync: jest.fn(async () => undefined),
}));
jest.mock("@/services/vault", () => ({
    vault: {
        unlock: jest.fn(),
        lock: jest.fn(),
        destroy: jest.fn(async () => undefined),
    },
}));
jest.mock("@/services/recordCache", () => ({
    recordCache: {
        save: jest.fn(async () => true),
        load: jest.fn(async () => undefined),
        remove: jest.fn(async () => undefined),
    },
}));

const HDID = "HDID1";
const details = (expired: boolean) =>
    ({ idToken: "id", accessToken: "a", expired, hdid: HDID }) as never;

const useAuth = (expired: boolean, failure?: "rejected" | "network") => {
    const auth = fakeAuth(details(expired));
    (auth as { getRestoreFailure?: () => unknown }).getRestoreFailure = () =>
        failure;
    services.initialize(configFixture, auth);
    return auth;
};

const seedImmunizations = () =>
    useImmunizationStore.setState({
        states: {
            [HDID]: {
                data: [{ id: "i1" }],
                status: LoadStatus.LOADED,
                statusMessage: "",
                recommendations: [],
            },
        },
    } as never);

describe("local session", () => {
    const connectivity = () => useConnectivityStore.getState();

    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(recordCache.load).mockResolvedValue(undefined);
        useAppLockStore.setState({
            enabled: true,
            locked: false,
            beforeUnlock: undefined,
        });
        useConnectivityStore.setState({
            isOnline: true,
            serviceUnavailable: false,
            sessionStatus: "live",
            savedAt: undefined,
            syncRequests: 0,
        });
    });

    afterEach(() => {
        jest.useRealTimers();
        resetStores();
    });

    describe("prepareLocalSession", () => {
        it("does nothing when the login works", () => {
            useAuth(false);
            expect(prepareLocalSession()).toBe(false);
            expect(useAppLockStore.getState().locked).toBe(false);
        });

        it("offline with device security: locks, to open the saved copy after the prompt", async () => {
            useAuth(false);
            useConnectivityStore.setState({ isOnline: false });
            expect(prepareLocalSession()).toBe(true);
            const lock = useAppLockStore.getState();
            expect(lock.locked).toBe(true);
            expect(lock.beforeUnlock).toBeDefined();

            await lock.beforeUnlock?.();
            expect(recordCache.load).toHaveBeenCalledWith(HDID);
        });

        it("a refresh that could not reach Keycloak counts as offline, not as an expired login", async () => {
            useAuth(true, "network");
            expect(prepareLocalSession()).toBe(true);
            expect(connectivity().serviceUnavailable).toBe(true);
            jest.mocked(recordCache.load).mockResolvedValue({
                version: 1,
                savedAt: 5,
                hdid: HDID,
                data: { user: { hdid: HDID }, datasets: {} },
            });
            await useAppLockStore.getState().beforeUnlock?.();
            expect(connectivity().sessionStatus).toBe("offline");
        });

        it("a refused refresh token, online, is the expired session", async () => {
            useAuth(true, "rejected");
            jest.mocked(recordCache.load).mockResolvedValue({
                version: 1,
                savedAt: 5,
                hdid: HDID,
                data: { user: { hdid: HDID }, datasets: {} },
            });
            expect(prepareLocalSession()).toBe(true);
            await useAppLockStore.getState().beforeUnlock?.();
            expect(connectivity().sessionStatus).toBe("expired");
            expect(connectivity().savedAt).toBe(5);
        });

        it("no device security: nothing opens offline", () => {
            useAuth(false);
            useAppLockStore.setState({ enabled: false });
            useConnectivityStore.setState({ isOnline: false });
            expect(prepareLocalSession()).toBe(false);
            expect(useAppLockStore.getState().locked).toBe(false);
        });

        it("no session left: keeps the copy for that person's next login", () => {
            services.initialize(configFixture, fakeAuth());
            expect(prepareLocalSession()).toBe(false);
            expect(recordCache.remove).not.toHaveBeenCalled();
        });
    });

    describe("restoreLocalSession", () => {
        it("opens the saved copy and lets the user in", async () => {
            services.initialize(configFixture, fakeAuth());
            jest.mocked(recordCache.load).mockResolvedValue({
                version: 1,
                savedAt: 7,
                hdid: HDID,
                data: {
                    user: { hdid: HDID, acceptedTermsOfService: true },
                    datasets: {
                        immunization: {
                            data: [{ id: "i1" }],
                            status: LoadStatus.LOADED,
                        },
                    },
                },
            });
            await restoreLocalSession(HDID, "offline");
            expect(useAuthStore.getState().isAuthenticated).toBe(true);
            expect(useUserStore.getState().user.acceptedTermsOfService).toBe(
                true
            );
            expect(useUserStore.getState().essentialDataLoaded).toBe(true);
            expect(useImmunizationStore.getState().states[HDID].status).toBe(
                LoadStatus.LOADED
            );
            expect(connectivity().sessionStatus).toBe("offline");
            expect(connectivity().savedAt).toBe(7);
        });

        it("with no saved copy, falls back to a normal login", async () => {
            services.initialize(configFixture, fakeAuth());
            await restoreLocalSession(HDID, "offline");
            expect(useAuthStore.getState().isAuthenticated).toBe(false);
        });
    });

    describe("buildSnapshot", () => {
        it("holds only what finished loading", () => {
            seedImmunizations();
            useNoteStore.setState({ status: LoadStatus.REQUESTED });
            const snapshot = buildSnapshot(HDID);
            expect(snapshot.datasets.immunization).toBeDefined();
            expect(snapshot.notes).toBeUndefined();
        });

        it("leaves a pending dependent's immunizations out, from the store and from the previous copy", () => {
            const hoursAgo = (hours: number) =>
                new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
            const aDependent = (ownerId: string, hours: number) => ({
                ownerId,
                creationDateTime: hoursAgo(hours),
                dependentInformation: {
                    hdid: ownerId,
                    firstname: "Sam",
                    lastname: "T",
                    PHN: ownerId,
                    dateOfBirth: "2020-01-01",
                },
            });
            const loaded = {
                data: [{ id: "i1" }],
                recommendations: [],
                status: LoadStatus.LOADED,
                statusMessage: "",
            };
            useDependentStore.setState({
                status: LoadStatus.LOADED,
                dependents: [
                    aDependent("D-NEW", 1),
                    aDependent("D-NEW-SAVED", 1),
                    aDependent("D-OLD", 25),
                ] as never,
            });
            useImmunizationStore.setState({
                states: { "D-NEW": loaded, "D-OLD": loaded },
            } as never);
            setLastCopy({
                dependentDatasets: {
                    "D-NEW-SAVED": { immunization: loaded },
                },
            });
            const immunizationKeys = [
                datasetKey(HDID, "immunization"),
                datasetKey("D-NEW", "immunization"),
                datasetKey("D-NEW-SAVED", "immunization"),
                datasetKey("D-OLD", "immunization"),
            ];
            immunizationKeys.forEach((key) => {
                markDatasetRefreshed(key, 1000);
                markDatasetFailed(key, 2000);
            });
            const snapshot = buildSnapshot(HDID);
            // the snapshot leaves out a pending dependent's times, and the live times keep every one
            const kept = [
                datasetKey(HDID, "immunization"),
                datasetKey("D-OLD", "immunization"),
            ];
            expect(Object.keys(snapshot.refreshed ?? {}).sort()).toEqual(
                kept.sort()
            );
            expect(Object.keys(snapshot.failed ?? {}).sort()).toEqual(
                kept.sort()
            );
            expect(Object.keys(getRefreshedTimes())).toHaveLength(4);
            expect(Object.keys(getFailedTimes())).toHaveLength(4);
            setLastCopy(undefined);
            resetSavedCopyState();
            expect(
                snapshot.dependentDatasets?.["D-NEW"]?.immunization
            ).toBeUndefined();
            expect(
                snapshot.dependentDatasets?.["D-NEW-SAVED"]?.immunization
            ).toBeUndefined();
            expect(
                snapshot.dependentDatasets?.["D-OLD"]?.immunization
            ).toBeDefined();
        });

        it("includes medications opened with a protective word", () => {
            useMedicationStore.setState({
                states: {
                    [HDID]: {
                        data: [{ id: "m1" }],
                        status: LoadStatus.LOADED,
                        statusMessage: "",
                        protectiveWordAttempts: 1,
                    },
                },
            } as never);
            expect(buildSnapshot(HDID).datasets.medication).toBeDefined();
        });

        it("leaves out medications still waiting for the word", () => {
            useMedicationStore.setState({
                states: {
                    [HDID]: {
                        data: [],
                        status: LoadStatus.PROTECTED,
                        statusMessage: "",
                        protectiveWordAttempts: 1,
                    },
                },
            } as never);
            expect(buildSnapshot(HDID).datasets.medication).toBeUndefined();
        });
    });

    describe("logging in again after a session expired", () => {
        const seed = () => {
            useUserStore.setState({
                user: { ...useUserStore.getState().user, hdid: HDID },
            });
            useNoteStore.setState({
                notes: [{ id: "n1", title: "first person's" }] as never,
                status: LoadStatus.LOADED,
            });
            useImmunizationStore.setState({
                states: {
                    [HDID]: {
                        data: [{ id: "saved" }],
                        recommendations: [],
                        status: LoadStatus.LOADED,
                        statusMessage: "",
                    },
                },
            } as never);
            markDatasetRefreshed(datasetKey(HDID, "notes"), Date.now());
            beginRelogin();
        };
        const signInAs = async (hdid: string) => {
            services.initialize(configFixture, {
                ...fakeAuth(),
                signIn: jest.fn(async () => ({
                    idToken: "i",
                    accessToken: "a",
                    refreshTokenTime: Date.now() / 1000 + 600,
                })),
                getOidcUserInfo: jest.fn(async () => ({ hdid })),
            } as never);
            await useAuthStore.getState().signIn("/home");
        };

        it("a different person sees nothing of the first person's", async () => {
            seed();
            await signInAs("SOMEONE-ELSE");
            expect(useNoteStore.getState().notes).toEqual([]);
            expect(useNoteStore.getState().status).toBe(LoadStatus.NONE);
            expect(
                useImmunizationStore.getState().states[HDID]
            ).toBeUndefined();
            expect(
                datasetRefreshedAt(datasetKey(HDID, "notes"))
            ).toBeUndefined();
            expect(buildSnapshot("SOMEONE-ELSE").notes).toBeUndefined();
        });

        it("the same person keeps their records", async () => {
            seed();
            await signInAs(HDID);
            expect(useNoteStore.getState().notes).toHaveLength(1);
            expect(
                useImmunizationStore.getState().states[HDID]?.data
            ).toHaveLength(1);
            expect(datasetRefreshedAt(datasetKey(HDID, "notes"))).toBeDefined();
        });
    });

    describe("beginRelogin", () => {
        it("drops the refused session and leaves the banner state", () => {
            const auth = useAuth(true, "rejected");
            useConnectivityStore.setState({ sessionStatus: "expired" });
            useAuthStore.setState({ isAuthenticated: true });
            beginRelogin();
            expect(auth.clearState).toHaveBeenCalled();
            expect(useAuthStore.getState().isAuthenticated).toBe(false);
            expect(connectivity().sessionStatus).toBe("live");
        });
    });

    describe("recoverSession", () => {
        it("device security: a live session keeps the saved copy; its age decides", async () => {
            useAuth(false);
            useAppLockStore.setState({ enabled: true });
            useUserStore.setState({
                user: Object.assign(useUserStore.getState().user, {
                    hdid: HDID,
                }),
            });
            seedImmunizations();
            await recoverSession();
            expect(useImmunizationStore.getState().states[HDID].status).toBe(
                LoadStatus.LOADED
            );
            expect(connectivity().syncRequests).toBe(0);
        });
    });

    describe("a lock while the app is open", () => {
        const live = {
            idToken: "id",
            accessToken: "a",
            expired: false,
            hdid: HDID,
            refreshTokenTime: Math.floor(Date.now() / 1000) + 300,
        } as never;
        const sealable = (result: UnsealResult = "unsealed") => {
            const auth = fakeAuth(live);
            let sealed = false;
            const extra = {
                isSealed: () => sealed,
                seal: jest.fn(async () => {
                    sealed = true;
                }),
                unseal: jest.fn(async () => {
                    if (result !== "cancelled" && result !== "unavailable") {
                        sealed = false;
                    }
                    return result;
                }),
            };
            Object.assign(auth, extra);
            services.initialize(configFixture, auth);
            useAuthStore.setState({ isAuthenticated: true });
            const markSealed = () => {
                sealed = true;
            };
            return { auth, markSealed, ...extra };
        };
        afterEach(() => {
            useAuthStore.getState().clearStorage();
        });

        it("takes the tokens out of memory, and nothing puts them back while locked", async () => {
            const { auth, seal } = sealable();
            useAuthStore.getState().handleSuccessfulAuthentication(live);
            const unset = jest.spyOn(services.http, "unsetAuthorizationHeader");
            const setHeader = jest.spyOn(
                services.http,
                "setAuthorizationHeader"
            );

            await sealSession();
            expect(seal).toHaveBeenCalledTimes(1);
            expect(unset).toHaveBeenCalled();
            expect(useAuthStore.getState().tokenDetails).toBeUndefined();
            // the screens under the lock stay signed in
            expect(useAuthStore.getState().isAuthenticated).toBe(true);

            await refreshTokenIfDue();
            useAuthStore.getState().handleSuccessfulAuthentication(live);
            expect(auth.refreshToken).not.toHaveBeenCalled();
            expect(setHeader).not.toHaveBeenCalled();
        });

        it("unlocking puts them back to work", async () => {
            const { unseal } = sealable();
            await sealSession();
            const setHeader = jest.spyOn(
                services.http,
                "setAuthorizationHeader"
            );
            await expect(unsealSession()).resolves.toBe(true);
            expect(unseal).toHaveBeenCalledTimes(1);
            expect(setHeader).toHaveBeenCalledWith("a");
            expect(useAuthStore.getState().tokenDetails).toBe(live);
        });

        it("waits for the lock to finish sealing before unsealing", async () => {
            const { seal, unseal, markSealed } = sealable();
            let finish: () => void = () => undefined;
            seal.mockImplementation(
                () =>
                    new Promise<void>((resolve) => {
                        finish = () => {
                            markSealed();
                            resolve();
                        };
                    })
            );
            void sealSession();
            const unlocking = unsealSession();
            await new Promise((resolve) => setImmediate(resolve));
            expect(unseal).not.toHaveBeenCalled();
            finish();
            await unlocking;
            expect(unseal).toHaveBeenCalledTimes(1);
        });

        it("keeps the lock on when the key's prompt is turned down", async () => {
            sealable("cancelled");
            await sealSession();
            const setHeader = jest.spyOn(
                services.http,
                "setAuthorizationHeader"
            );
            await expect(unsealSession()).resolves.toBe(false);
            expect(setHeader).not.toHaveBeenCalled();
        });

        it("keeps the lock on, and the login, when it could not be read this time", async () => {
            sealable("unavailable");
            await sealSession();
            const setHeader = jest.spyOn(
                services.http,
                "setAuthorizationHeader"
            );
            await expect(unsealSession()).resolves.toBe(false);
            expect(setHeader).not.toHaveBeenCalled();
            expect(useAuthStore.getState().isAuthenticated).toBe(true);
        });

        it("a login nothing can read any more ends", async () => {
            sealable("unreadable");
            await sealSession();
            await expect(unsealSession()).resolves.toBe(true);
            expect(useAuthStore.getState().isAuthenticated).toBe(false);
        });

        it("a login whose key went with the screen lock ends, and device security goes off", async () => {
            sealable("keyGone");
            useAppLockStore.setState({ enabled: true });
            await sealSession();
            await expect(unsealSession()).resolves.toBe(true);
            expect(useAuthStore.getState().isAuthenticated).toBe(false);
            expect(useAppLockStore.getState().enabled).toBe(false);
            expect(useAppLockStore.getState().turnedOffBySystem).toEqual({
                loginLost: true,
            });
            useAppLockStore.setState({ turnedOffBySystem: undefined });
        });

        it("a lock still taking the tokens away does not hold up the next login", async () => {
            const { seal } = sealable();
            let finish: () => void = () => undefined;
            seal.mockReturnValue(
                new Promise<void>((resolve) => {
                    finish = resolve;
                })
            );
            const sealing = sealSession();

            // signed out, and logged in again, while that lock still waits on a refresh
            await useAuthStore.getState().signOut();
            const setHeader = jest.spyOn(
                services.http,
                "setAuthorizationHeader"
            );
            useAuthStore.getState().handleSuccessfulAuthentication(live);
            expect(setHeader).toHaveBeenCalledWith("a");
            expect(useAuthStore.getState().tokenDetails).toBeDefined();

            finish();
            await sealing;
        });

        describe("signing out from the lock screen", () => {
            beforeEach(() => {
                jest.mocked(vault.unlock).mockResolvedValue("unlocked");
            });

            it("unseals the login first, so Keycloak hears of it", async () => {
                const { auth, unseal } = sealable();
                await sealSession();
                await expect(signOutFromLock()).resolves.toBe(true);
                expect(unseal).toHaveBeenCalledTimes(1);
                expect(auth.signOut).toHaveBeenCalledTimes(1);
            });

            it("waits for a lock still taking the tokens away", async () => {
                const { seal, unseal } = sealable();
                let finish: () => void = () => undefined;
                seal.mockReturnValue(
                    new Promise<void>((resolve) => {
                        finish = resolve;
                    })
                );
                void sealSession();
                const signingOut = signOutFromLock();
                await new Promise((resolve) => setImmediate(resolve));
                expect(unseal).not.toHaveBeenCalled();

                finish();
                await expect(signingOut).resolves.toBe(true);
                expect(unseal).toHaveBeenCalledTimes(1);
            });

            it("turns device security off when the prompt passes but the key went with the old screen lock", async () => {
                const { auth } = sealable("keyGone");
                useAppLockStore.setState({ enabled: true });
                await sealSession();
                await expect(signOutFromLock()).resolves.toBe(true);
                expect(auth.signOut).toHaveBeenCalledTimes(1);
                expect(useAppLockStore.getState().enabled).toBe(false);
                expect(useAppLockStore.getState().turnedOffBySystem).toEqual({
                    loginLost: true,
                });
                useAppLockStore.setState({ turnedOffBySystem: undefined });
            });

            it("does nothing when the key's own prompt is turned down", async () => {
                const { auth } = sealable("cancelled");
                await sealSession();
                await expect(signOutFromLock()).resolves.toBe(false);
                expect(auth.signOut).not.toHaveBeenCalled();
                expect(useAuthStore.getState().isAuthenticated).toBe(true);
            });

            it("still signs out a login that could not be unsealed: the only way off the lock screen", async () => {
                const { auth } = sealable("unavailable");
                await sealSession();
                await expect(signOutFromLock()).resolves.toBe(true);
                expect(auth.signOut).toHaveBeenCalledTimes(1);
            });
        });

        it("a login on hold is picked up again once unsealed, not while sealed", async () => {
            const { auth } = sealable();
            jest.mocked(auth.refreshToken).mockResolvedValue(true);
            useConnectivityStore.setState({ sessionStatus: "offline" });
            await sealSession();

            await recoverSession();
            expect(auth.refreshToken).not.toHaveBeenCalled();
            expect(connectivity().sessionStatus).toBe("offline");

            await unsealSession();
            await new Promise((resolve) => setImmediate(resolve));
            expect(auth.refreshToken).toHaveBeenCalledWith(true);
        });
    });

    it("opening the saved copy brings back dependents and their records", async () => {
        useAuth(false);
        useConnectivityStore.setState({ isOnline: false });
        jest.mocked(recordCache.load).mockResolvedValue({
            version: 1,
            savedAt: 5,
            hdid: HDID,
            data: {
                user: { hdid: HDID },
                datasets: {},
                dependents: [{ ownerId: "D1" }],
                dependentDatasets: {
                    D1: {
                        immunization: {
                            data: [{ id: "i1" }],
                            status: LoadStatus.LOADED,
                        },
                    },
                },
            },
        });
        await restoreLocalSession(HDID, "offline");
        expect(useDependentStore.getState().dependents).toEqual([
            { ownerId: "D1" },
        ]);
        expect(useDependentStore.getState().status).toBe(LoadStatus.LOADED);
        expect(useImmunizationStore.getState().states.D1?.status).toBe(
            LoadStatus.LOADED
        );
    });

    describe("a refresh that does not finish", () => {
        const person = (status: LoadStatus, data: unknown[]) =>
            useImmunizationStore.setState({
                states: {
                    [HDID]: {
                        data,
                        recommendations: [],
                        status,
                        statusMessage: "",
                    },
                },
            } as never);
        const saved = () =>
            buildSnapshot(HDID).datasets.immunization as
                { status: LoadStatus; data: unknown[] } | undefined;

        it("the copy keeps the last good records of a failed or unfinished refresh", () => {
            person(LoadStatus.ERROR, [{ id: "old" }]);
            expect(saved()).toEqual(
                expect.objectContaining({
                    status: LoadStatus.LOADED,
                    data: [{ id: "old" }],
                })
            );
            person(LoadStatus.NONE, [{ id: "old" }]);
            expect(saved()?.data).toEqual([{ id: "old" }]);
        });

        it("a first load that failed adds nothing to the copy", () => {
            person(LoadStatus.ERROR, []);
            expect(saved()).toBeUndefined();
        });

        describe("saving", () => {
            let stop: () => void;
            const settle = async () => {
                await jest.advanceTimersByTimeAsync(2100);
            };
            beforeEach(() => {
                jest.useFakeTimers();
                useAppLockStore.setState({ enabled: true, locked: false });
                useAuthStore.setState({ isAuthenticated: true });
                useUserStore.setState({
                    essentialDataLoaded: true,
                    user: Object.assign(useUserStore.getState().user, {
                        hdid: HDID,
                    }),
                });
                jest.mocked(recordCache.save).mockClear();
                setCopyReadFor(HDID);
                stop = startRecordCacheSync();
            });
            afterEach(() => {
                stop();
                useConnectivityStore.setState({ pullInProgress: false });
                useAppLockStore.setState({ enabled: false });
            });

            it("waits for a pull to finish, then saves", async () => {
                useConnectivityStore.setState({ pullInProgress: true });
                person(LoadStatus.LOADED, [{ id: "new" }]);
                await settle();
                expect(recordCache.save).not.toHaveBeenCalled();
                useConnectivityStore.setState({ pullInProgress: false });
                await settle();
                expect(recordCache.save).toHaveBeenCalledTimes(1);
            });

            it("still saves while something is being fetched, keeping that one's last good records", async () => {
                setLastCopy({
                    datasets: {
                        immunization: { data: [{ id: "saved" }] },
                    },
                });
                person(LoadStatus.REQUESTED, []);
                jest.advanceTimersByTime(2000);
                expect(recordCache.save).toHaveBeenCalledTimes(1);
                expect(saved()?.data).toEqual([{ id: "saved" }]);
            });

            it("doesn't save before the copy is read, which would overwrite it", () => {
                setCopyReadFor(undefined);
                person(LoadStatus.LOADED, [{ id: "new" }]);
                jest.advanceTimersByTime(2000);
                expect(recordCache.save).not.toHaveBeenCalled();
            });
        });
    });

    describe("startRecordCacheSync", () => {
        const signedIn = () => {
            useAuthStore.setState({ isAuthenticated: true });
            useUserStore.setState({
                essentialDataLoaded: true,
                user: Object.assign(useUserStore.getState().user, {
                    hdid: HDID,
                }),
            });
        };

        it("saves shortly after records change", () => {
            jest.useFakeTimers();
            signedIn();
            setCopyReadFor(HDID);
            const stop = startRecordCacheSync();
            seedImmunizations();
            jest.advanceTimersByTime(1999);
            expect(recordCache.save).not.toHaveBeenCalled();
            jest.advanceTimersByTime(1);
            expect(recordCache.save).toHaveBeenCalledTimes(1);
            stop();
        });

        describe("before the copy has been read", () => {
            it("saves nothing, and asks to read it again once there are records", () => {
                jest.useFakeTimers();
                signedIn();
                setCopyReadFor(undefined);
                setLastCopy(undefined);
                useImmunizationStore.setState({ states: {} });
                const retry = jest.fn();
                setCopyReadRetry(retry);
                const stop = startRecordCacheSync();
                useConnectivityStore.setState({ syncRequests: 7 });
                jest.advanceTimersByTime(3000);
                expect(retry).not.toHaveBeenCalled();
                seedImmunizations();
                jest.advanceTimersByTime(3000);
                expect(retry).toHaveBeenCalledTimes(1);
                expect(recordCache.save).not.toHaveBeenCalled();
                setCopyReadRetry(undefined);
                stop();
            });
        });

        it("saves with no expiry: the copy stays until it is cleared", () => {
            jest.useFakeTimers();
            signedIn();
            setCopyReadFor(HDID);
            const stop = startRecordCacheSync();
            seedImmunizations();
            jest.advanceTimersByTime(2000);
            const call = jest.mocked(recordCache.save).mock.calls[0];
            expect(call).toHaveLength(3);
            expect(call[0]).toBe(HDID);
            stop();
        });

        it.each([
            [
                "device security is off",
                () => useAppLockStore.setState({ enabled: false }),
            ],
            [
                "the app is locked",
                () => useAppLockStore.setState({ locked: true }),
            ],
            [
                "offline",
                () => useConnectivityStore.setState({ isOnline: false }),
            ],
            [
                "the login expired",
                () =>
                    useConnectivityStore.setState({ sessionStatus: "expired" }),
            ],
        ])("does not save when %s", (_name, arrange) => {
            jest.useFakeTimers();
            signedIn();
            arrange();
            const stop = startRecordCacheSync();
            seedImmunizations();
            jest.advanceTimersByTime(3000);
            expect(recordCache.save).not.toHaveBeenCalled();
            stop();
        });
    });
});
