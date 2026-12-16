import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { LoadStatus } from "@/models/datasetState";
import { services } from "@/services/container";
import { useAuthStore } from "@/stores/auth.store";
import { useConnectivityStore } from "@/stores/connectivity.store";
import { useErrorStore } from "@/stores/error.store";
import { useImmunizationStore } from "@/stores/immunization.store";
import { probeService, recoverSession } from "@/stores/sessionRecovery";
import { useUserStore } from "@/stores/user.store";
import { configFixture, fakeAuth, resetStores } from "@/test/fixtures";

const HDID = "HDID1";
const details = (expired: boolean) =>
    ({ idToken: "id", accessToken: "a", expired, hdid: HDID }) as never;

const useAuth = (expired: boolean) => {
    const auth = fakeAuth(details(expired));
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

describe("session recovery", () => {
    const connectivity = () => useConnectivityStore.getState();

    beforeEach(() => {
        jest.clearAllMocks();
        useConnectivityStore.setState({
            isOnline: true,
            serviceUnavailable: false,
            sessionStatus: "live",
            savedAt: undefined,
            syncRequests: 0,
        });
    });

    afterEach(() => {
        resetStores();
    });

    describe("recoverSession", () => {
        it("signing out while it waits leaves nothing behind", async () => {
            useAuth(false);
            let refreshed: (value: boolean) => void = () => undefined;
            const auth = services.auth;
            jest.spyOn(auth, "refreshToken").mockReturnValue(
                new Promise<boolean>((resolve) => {
                    refreshed = resolve;
                })
            );
            const info = jest.spyOn(auth, "getOidcUserInfo");
            const recovering = recoverSession();
            await useAuthStore.getState().signOut();
            refreshed(true);
            await recovering;
            expect(info).not.toHaveBeenCalled();
            expect(useUserStore.getState().user.hdid).toBe("");
        });

        it("signing out during its user info writes no identity", async () => {
            useAuth(false);
            let answer: (value: never) => void = () => undefined;
            const auth = services.auth;
            jest.spyOn(auth, "refreshToken").mockResolvedValue(true);
            jest.spyOn(auth, "getOidcUserInfo").mockReturnValue(
                new Promise((resolve) => {
                    answer = resolve;
                })
            );
            const recovering = recoverSession();
            await new Promise((resolve) => setImmediate(resolve));
            await useAuthStore.getState().signOut();
            answer({ hdid: "USER-A" } as never);
            await recovering;
            expect(useUserStore.getState().user.hdid).toBe("");
            expect(useErrorStore.getState().errors).toHaveLength(0);
        });

        it("without device security, a live session just syncs again", async () => {
            useAuth(false);
            useUserStore.setState({
                user: Object.assign(useUserStore.getState().user, {
                    hdid: HDID,
                }),
            });
            seedImmunizations();
            await recoverSession();
            expect(useImmunizationStore.getState().states[HDID].status).toBe(
                LoadStatus.NONE
            );
            expect(connectivity().syncRequests).toBe(1);
        });

        it("offline session: a refused token becomes the expired banner", async () => {
            const auth = useAuth(true);
            jest.mocked(auth.refreshToken).mockRejectedValue({
                code: "invalid_grant",
            });
            useConnectivityStore.setState({
                sessionStatus: "offline",
                savedAt: 9,
            });
            await recoverSession();
            expect(connectivity().sessionStatus).toBe("expired");
            expect(connectivity().savedAt).toBe(9);
        });

        it("offline session: another network failure stays offline", async () => {
            const auth = useAuth(true);
            jest.mocked(auth.refreshToken).mockRejectedValue(
                new TypeError("Network request failed")
            );
            useConnectivityStore.setState({ sessionStatus: "offline" });
            await recoverSession();
            expect(connectivity().sessionStatus).toBe("offline");
            expect(connectivity().syncRequests).toBe(0);
        });
    });

    describe("probeService", () => {
        afterEach(() => {
            jest.restoreAllMocks();
        });

        it("no answer leaves it unavailable, quietly", async () => {
            useConnectivityStore.setState({ serviceUnavailable: true });
            jest.spyOn(global, "fetch").mockRejectedValue(new Error("down"));
            await expect(probeService()).resolves.toBeUndefined();
            expect(connectivity().serviceUnavailable).toBe(true);
        });
    });
});
