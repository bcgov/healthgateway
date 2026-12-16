import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { services } from "@/services/container";
import { useAuthStore } from "@/stores/auth.store";
import { useConnectivityStore } from "@/stores/connectivity.store";
import {
    configFixture,
    fakeAuth,
    resetStores,
    tokenDetails,
} from "@/test/fixtures";

describe("auth store", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
        resetStores();
    });

    it("a refresh with no answer keeps the login and tries again", async () => {
        const auth = fakeAuth(tokenDetails);
        (auth.refreshToken as jest.Mock<() => Promise<boolean>>)
            .mockRejectedValueOnce(new TypeError("Network request failed"))
            .mockResolvedValue(true);
        services.initialize(configFixture, auth);
        jest.setSystemTime(new Date("2026-10-29T00:00:00.000Z"));
        const soon = () => ({
            ...tokenDetails,
            refreshTokenTime: Math.floor(Date.now() / 1000) + 1,
        });
        (
            auth.getOidcTokenDetails as jest.Mock<() => typeof tokenDetails>
        ).mockImplementation(soon);
        useAuthStore.getState().handleSuccessfulAuthentication(soon());
        await jest.advanceTimersByTimeAsync(1000);
        expect(auth.signOut).not.toHaveBeenCalled();
        expect(useAuthStore.getState().isAuthenticated).toBe(true);
        expect(useConnectivityStore.getState().serviceUnavailable).toBe(true);
        await jest.advanceTimersByTimeAsync(30000);
        expect(auth.refreshToken).toHaveBeenCalledTimes(2);
        useConnectivityStore.setState({ serviceUnavailable: false });
    });

    const failRefresh = (error: Error) => {
        const auth = fakeAuth(tokenDetails);
        (
            auth.refreshToken as jest.Mock<() => Promise<boolean>>
        ).mockRejectedValue(error);
        services.initialize(configFixture, auth);
        jest.setSystemTime(new Date("2026-10-29T00:00:00.000Z"));
        useAuthStore.getState().handleSuccessfulAuthentication({
            ...tokenDetails,
            refreshTokenTime: Math.floor(Date.now() / 1000) + 1,
        });
        return auth;
    };

    it("a failure that is not a lost connection or a refusal stops retrying after three", async () => {
        const auth = failRefresh(new SyntaxError("Unexpected token <"));
        await jest.advanceTimersByTimeAsync(1000);
        expect(useConnectivityStore.getState().serviceUnavailable).toBe(false);
        expect(auth.signOut).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(60000);
        expect(auth.refreshToken).toHaveBeenCalledTimes(3);
        expect(auth.signOut).toHaveBeenCalled();
        expect(useAuthStore.getState().isAuthenticated).toBe(false);
    });

    it("a TypeError that is not a lost connection stops retrying too", async () => {
        const auth = failRefresh(
            new TypeError("Cannot read properties of undefined")
        );
        await jest.advanceTimersByTimeAsync(61000);
        expect(auth.refreshToken).toHaveBeenCalledTimes(3);
        expect(auth.signOut).toHaveBeenCalled();
    });

    it("a lost connection keeps retrying for as long as it lasts", async () => {
        const auth = failRefresh(new TypeError("Network request failed"));
        await jest.advanceTimersByTimeAsync(1000 + 30000 * 5);
        expect(auth.refreshToken).toHaveBeenCalledTimes(6);
        expect(auth.signOut).not.toHaveBeenCalled();
        useConnectivityStore.setState({ serviceUnavailable: false });
    });
});
