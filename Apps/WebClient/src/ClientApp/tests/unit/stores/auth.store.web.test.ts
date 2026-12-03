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

    it("a refresh with no answer signs out", async () => {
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
        expect(auth.signOut).toHaveBeenCalled();
    });
});
