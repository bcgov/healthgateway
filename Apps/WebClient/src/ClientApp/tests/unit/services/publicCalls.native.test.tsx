import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { logger } from "@/services/logger";
import { useConnectivityStore } from "@/stores/connectivity.store";

describe("calls that need no login", () => {
    afterEach(() => {
        jest.restoreAllMocks();
        useConnectivityStore.getState().setSessionStatus("live");
    });

    it("failures with a login on hold are logged quietly, not as console errors", () => {
        const error = jest
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        logger.setLevel("debug");
        jest.spyOn(console, "debug").mockImplementation(() => undefined);
        useConnectivityStore.getState().setSessionStatus("expired");
        logger.error("expected");
        expect(error).not.toHaveBeenCalled();
        useConnectivityStore.getState().setSessionStatus("live");
        logger.error("real");
        expect(error).toHaveBeenCalledTimes(1);
        logger.setLevel("silent");
    });
});
