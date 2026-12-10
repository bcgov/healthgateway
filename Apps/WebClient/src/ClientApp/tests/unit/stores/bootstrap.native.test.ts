import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { Platform } from "react-native";

import type { UnsealResult } from "@/services/auth/authService";
import { services } from "@/services/container";
import { useAppLockStore } from "@/stores/appLock.store";
import { useAuthStore } from "@/stores/auth.store";
import { bootstrap } from "@/stores/bootstrap";
import { MobileConfigurationError } from "@/stores/config.store";
import { useUserStore } from "@/stores/user.store";
import { configFixture, resetStores } from "@/test/fixtures";
import { getLocalAuthMethod } from "@/utils/localAuth";

jest.mock("@/services/vault", () => ({
    vault: {
        unlock: jest.fn(async () => "unlocked"),
        lock: jest.fn(),
        destroy: jest.fn(async () => undefined),
    },
}));

jest.mock("@/utils/localAuth", () => ({
    getLocalAuthMethod: jest.fn(),
}));
const method = jest.mocked(getLocalAuthMethod);

const mockCreateAuth = jest.fn<(config: unknown) => unknown>();
jest.mock("@/services/auth", () => ({
    createAuthService: (config: unknown) => mockCreateAuth(config),
}));

const details = {
    idToken: "i",
    accessToken: "a",
    expired: false,
    refreshTokenTime: Math.floor(Date.now() / 1000) + 300,
    hdid: "OLD",
};
const fakeService = (init: Promise<void>, info: Promise<unknown>) => ({
    init: jest.fn(() => init),
    getOidcTokenDetails: jest.fn(() => details),
    getOidcUserInfo: jest.fn(() => info),
    getRestoreFailure: () => undefined,
    signOut: jest.fn(async () => undefined),
    clearState: jest.fn(),
    refreshToken: jest.fn(async () => false),
});

/**
 * A start-up that signs in schedules the token refresh for `refreshTokenTime`, five minutes out, on a real timer.
 * resetStores() leaves it running, which keeps the Jest worker alive after the file ends; clearStorage() cancels it.
 */
const clearSession = () => {
    if (services.isInitialized) {
        useAuthStore.getState().clearStorage();
    }
};

describe("native sign-in settings", () => {
    beforeEach(() => {
        useAppLockStore.setState({ enabled: false });
    });
    afterEach(() => {
        clearSession();
        jest.restoreAllMocks();
        mockCreateAuth.mockReset();
        resetStores();
    });

    it("signs in with the mobile client and scopes at the mobile endpoint, not the web client's", async () => {
        jest.spyOn(services.config, "getConfiguration").mockResolvedValue(
            configFixture
        );
        mockCreateAuth.mockReturnValue(
            fakeService(Promise.resolve(), Promise.resolve({}))
        );
        await expect(bootstrap("/")).resolves.toBe(true);
        expect(mockCreateAuth).toHaveBeenCalledWith({
            authority: "https://sso.test/auth/realms/hg-mobile",
            clientId: Platform.select({
                ios: "hg-mobile-ios",
                android: "hg-mobile-android",
            }),
            scope: configFixture.webClient.mobile!.authentication!.scope,
            callbacks: null,
        });
    });

    it("stops start-up when the server leaves out a setting", async () => {
        jest.spyOn(services.config, "getConfiguration").mockResolvedValue({
            ...configFixture,
            webClient: {
                ...configFixture.webClient,
                mobile: { authentication: { endpoint: "https://sso.test/x" } },
            },
        });
        await expect(bootstrap("/")).rejects.toBeInstanceOf(
            MobileConfigurationError
        );
        expect(mockCreateAuth).not.toHaveBeenCalled();
    });
});

describe("device security, a sealed login", () => {
    const retrieveEssentialData = jest.fn(async () => undefined);
    const realRetrieve = useUserStore.getState().retrieveEssentialData;
    const sealedService = (result: UnsealResult) => {
        let sealed = true;
        let cleared = false;
        const service = {
            ...fakeService(
                Promise.resolve(),
                Promise.resolve({ hdid: "OLD", idp: "BCSC" })
            ),
            init: jest.fn(async (_options?: unknown) => undefined),
            // as the real service: ending the login drops the sealed copy too
            clearState: jest.fn(() => {
                sealed = false;
                cleared = true;
            }),
            getOidcTokenDetails: jest.fn(() => (cleared ? null : details)),
            isSealed: () => sealed,
            unseal: jest.fn(async (_options?: unknown) => {
                if (result !== "cancelled" && result !== "unavailable") {
                    sealed = false;
                }
                return result;
            }),
        };
        mockCreateAuth.mockReturnValue(service);
        return service;
    };

    beforeEach(() => {
        jest.spyOn(services.config, "getConfiguration").mockResolvedValue(
            configFixture
        );
        jest.spyOn(useAppLockStore.getState(), "hydrate").mockImplementation(
            async () => useAppLockStore.setState({ enabled: true })
        );
        retrieveEssentialData.mockClear();
        useUserStore.setState({ retrieveEssentialData });
        method.mockResolvedValue("faceId");
    });
    afterEach(() => {
        clearSession();
        jest.restoreAllMocks();
        mockCreateAuth.mockReset();
        useUserStore.setState({ retrieveEssentialData: realRetrieve });
        useAppLockStore.setState({
            enabled: false,
            locked: false,
            beforeUnlock: undefined,
            turnedOffBySystem: undefined,
        });
        resetStores();
    });

    it("locks at launch, and uses nothing of the login until the prompt passes", async () => {
        const service = sealedService("unsealed");
        await expect(bootstrap("/")).resolves.toBe(true);
        expect(service.init).toHaveBeenCalledWith({
            keepSessionOnFailure: true,
            sealed: true,
        });
        expect(useAppLockStore.getState().locked).toBe(true);
        expect(useAppLockStore.getState().beforeUnlock).toBeDefined();
        expect(service.unseal).not.toHaveBeenCalled();
        expect(service.getOidcUserInfo).not.toHaveBeenCalled();
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it("unlocking unseals the login, then signs in and loads it, before the lock lifts", async () => {
        const service = sealedService("unsealed");
        await bootstrap("/");
        await expect(useAppLockStore.getState().unlock()).resolves.toBe(true);
        expect(service.unseal).toHaveBeenCalledWith({ restore: true });
        expect(useAuthStore.getState().isAuthenticated).toBe(true);
        expect(retrieveEssentialData).toHaveBeenCalled();
        expect(useAppLockStore.getState().locked).toBe(false);
        expect(useAppLockStore.getState().beforeUnlock).toBeUndefined();
    });

    it("stays locked when the key's own prompt is turned down", async () => {
        const service = sealedService("cancelled");
        await bootstrap("/");
        await expect(useAppLockStore.getState().unlock()).resolves.toBe(false);
        expect(useAppLockStore.getState().locked).toBe(true);
        expect(service.getOidcUserInfo).not.toHaveBeenCalled();
        // the next unlock tries again
        expect(useAppLockStore.getState().beforeUnlock).toBeDefined();
    });

    it("stays locked when the login could not be read this time", async () => {
        const service = sealedService("unavailable");
        await bootstrap("/");
        await expect(useAppLockStore.getState().unlock()).resolves.toBe(false);
        expect(useAppLockStore.getState().locked).toBe(true);
        expect(service.getOidcUserInfo).not.toHaveBeenCalled();
        expect(useAppLockStore.getState().beforeUnlock).toBeDefined();
    });

    it("lifts the lock onto the login when nothing can read the login", async () => {
        const service = sealedService("unreadable");
        await bootstrap("/");
        await expect(useAppLockStore.getState().unlock()).resolves.toBe(true);
        expect(service.getOidcUserInfo).not.toHaveBeenCalled();
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
        expect(useAppLockStore.getState().locked).toBe(false);
    });

    it("turns device security off at launch when the screen lock was removed, ending the sealed login", async () => {
        method.mockResolvedValue("none");
        const service = sealedService("unsealed");
        await expect(bootstrap("/")).resolves.toBe(true);
        expect(useAppLockStore.getState().enabled).toBe(false);
        expect(useAppLockStore.getState().locked).toBe(false);
        expect(useAppLockStore.getState().beforeUnlock).toBeUndefined();
        expect(useAppLockStore.getState().turnedOffBySystem).toEqual({
            loginLost: true,
        });
        expect(service.clearState).toHaveBeenCalled();
        expect(service.unseal).not.toHaveBeenCalled();
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it("turns device security off when the screen lock was removed and set up again, lifting the lock onto the login", async () => {
        const service = sealedService("keyGone");
        await bootstrap("/");
        await expect(useAppLockStore.getState().unlock()).resolves.toBe(true);
        expect(service.getOidcUserInfo).not.toHaveBeenCalled();
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
        expect(useAppLockStore.getState().locked).toBe(false);
        expect(useAppLockStore.getState().enabled).toBe(false);
        expect(useAppLockStore.getState().turnedOffBySystem).toEqual({
            loginLost: true,
        });
    });
});
