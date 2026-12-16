import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { waitFor } from "@testing-library/react-native";

import { HttpError } from "@/models/errors";
import { services } from "@/services/container";
import { HttpClient } from "@/services/http/httpClient";
import { logger } from "@/services/logger";
import { savedConfigKey, useConfigStore } from "@/stores/config.store";
import { useConnectivityStore } from "@/stores/connectivity.store";
import { useErrorStore } from "@/stores/error.store";
import { configFixture, jsonResponse } from "@/test/fixtures";

const reset = () => {
    useConnectivityStore.setState({
        isOnline: true,
        serviceUnavailable: false,
        sessionStatus: "live",
    });
    logger.setFailuresExpected(false);
};

describe("offline behaviour", () => {
    beforeEach(async () => {
        reset();
        useErrorStore.setState({ errors: [] });
        await AsyncStorage.clear();
    });

    afterEach(() => {
        reset();
        jest.restoreAllMocks();
    });

    describe("Health Gateway unreachable, with a connection", () => {
        const state = () => useConnectivityStore.getState();

        it("a call that gets no answer marks it unavailable", async () => {
            jest.spyOn(global, "fetch").mockRejectedValue(
                new TypeError("Network request failed")
            );
            await expect(new HttpClient().get("https://x")).rejects.toThrow(
                HttpError
            );
            expect(state().serviceUnavailable).toBe(true);
        });

        it("still tries while unavailable, and any answer clears it", async () => {
            useConnectivityStore.setState({ serviceUnavailable: true });
            jest.spyOn(global, "fetch").mockResolvedValue(
                jsonResponse({ ok: true })
            );
            await new HttpClient().get("https://x");
            expect(state().serviceUnavailable).toBe(false);
        });

        it("logs failures quietly while unreachable, not as console errors", () => {
            const error = jest
                .spyOn(console, "error")
                .mockImplementation(() => undefined);
            const warn = jest
                .spyOn(console, "warn")
                .mockImplementation(() => undefined);
            logger.setLevel("debug");
            jest.spyOn(console, "debug").mockImplementation(() => undefined);
            state().setServiceUnavailable(true);
            logger.error("expected");
            logger.warn("expected");
            expect(error).not.toHaveBeenCalled();
            expect(warn).not.toHaveBeenCalled();
            state().setServiceUnavailable(false);
            logger.error("real");
            expect(error).toHaveBeenCalledTimes(1);
            logger.setLevel("silent");
        });
    });

    describe("saved configuration", () => {
        const fail = () =>
            jest
                .spyOn(services.config, "getConfiguration")
                .mockRejectedValue(new Error("offline"));

        it("is saved on success and used offline with device security", async () => {
            jest.spyOn(services.config, "getConfiguration").mockResolvedValue(
                configFixture
            );
            await useConfigStore.getState().retrieve();
            jest.restoreAllMocks();
            fail();
            useConfigStore.setState({ config: undefined });
            await expect(
                useConfigStore.getState().retrieve(true)
            ).resolves.toEqual(configFixture);
            expect(useConfigStore.getState().status).toBe("loaded");
        });

        it("a load removes saved copies under addresses no environment uses", async () => {
            const legacy =
                "hg.config.saved:https://dev.healthgateway.gov.bc.ca/configuration";
            await AsyncStorage.setItem(legacy, JSON.stringify(configFixture));
            await AsyncStorage.setItem("hg.other", "kept");
            jest.spyOn(services.config, "getConfiguration").mockResolvedValue(
                configFixture
            );
            await useConfigStore.getState().retrieve();
            await waitFor(async () =>
                expect(await AsyncStorage.getItem(legacy)).toBeNull()
            );
            await expect(AsyncStorage.getItem("hg.other")).resolves.toBe(
                "kept"
            );
            await expect(
                AsyncStorage.getItem(savedConfigKey())
            ).resolves.not.toBeNull();
        });
    });
});
