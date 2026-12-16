import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { useConnectivityStore } from "@/stores/connectivity.store";
import { probeService } from "@/stores/sessionRecovery";
import { resetStores } from "@/test/fixtures";

describe("session recovery", () => {
    afterEach(() => {
        jest.restoreAllMocks();
        useConnectivityStore.setState({ serviceUnavailable: false });
        resetStores();
    });

    describe("probeService", () => {
        it("any answer clears unavailable, even a refusal", async () => {
            useConnectivityStore.setState({ serviceUnavailable: true });
            jest.spyOn(global, "fetch").mockResolvedValue(
                new Response(null, { status: 401 })
            );
            await probeService();
            expect(useConnectivityStore.getState().serviceUnavailable).toBe(
                false
            );
        });
    });
});
