import { afterEach, describe, expect, it, jest } from "@jest/globals";

import type {
    CacheConfiguration,
    MobileConfiguration,
} from "@/models/configData";
import { services } from "@/services/container";
import { logger } from "@/services/logger";
import {
    DEFAULT_CACHE_MS,
    MIN_CACHE_MS,
    selectCacheMs,
    useConfigStore,
} from "@/stores/config.store";
import { configFixture } from "@/test/fixtures";

const configWithMobile = (mobile: unknown) => ({
    ...configFixture,
    webClient: {
        ...configFixture.webClient,
        mobile: mobile as MobileConfiguration,
    },
});
const withMobile = (mobile: unknown) =>
    useConfigStore.setState({
        config: configWithMobile(mobile),
        status: "loaded",
    });
const state = () => useConfigStore.getState();

describe("mobile configuration", () => {
    afterEach(() => {
        jest.restoreAllMocks();
        useConfigStore.setState({ config: undefined });
    });

    describe("refresh", () => {
        it("keeps the current configuration when it cannot be read", async () => {
            withMobile({ minimumBuild: 1 });
            jest.spyOn(services.config, "getConfiguration").mockRejectedValue(
                new Error("offline")
            );
            await state().refresh();
            expect(state().config?.webClient.mobile?.minimumBuild).toBe(1);
        });

        it("reads nothing before start-up has loaded a configuration", async () => {
            // a cold start: the environment isn't known yet, so this would read Production's
            useConfigStore.setState({
                config: undefined,
                status: "idle",
                checkedAt: 0,
            });
            const read = jest.spyOn(services.config, "getConfiguration");
            await state().refresh();
            expect(read).not.toHaveBeenCalled();
            expect(state().config).toBeUndefined();
            expect(state().checkedAt).toBe(0);
        });

        it("reads nothing while start-up is loading one (a retry, an environment switch)", async () => {
            withMobile({ minimumBuild: 1 });
            useConfigStore.setState({ status: "loading" });
            const read = jest.spyOn(services.config, "getConfiguration");
            await state().refresh();
            expect(read).not.toHaveBeenCalled();
        });

        it("notes when it read the configuration", async () => {
            withMobile(undefined);
            useConfigStore.setState({ checkedAt: 0 });
            jest.spyOn(services.config, "getConfiguration").mockResolvedValue(
                configWithMobile(undefined)
            );
            await state().refresh();
            expect(state().checkedAt).toBeGreaterThan(0);
        });
    });

    describe("cache", () => {
        const withCache = (
            web: CacheConfiguration | undefined,
            mobile: CacheConfiguration | undefined
        ) =>
            useConfigStore.setState({
                config: {
                    ...configFixture,
                    webClient: {
                        ...configFixture.webClient,
                        cache: web,
                        mobile: { cache: mobile },
                    },
                },
            });
        const cacheMs = (service = "Communications") =>
            selectCacheMs(state(), service);

        it("uses the embedded 30 minutes with no cache block", () => {
            withCache(undefined, undefined);
            expect(cacheMs()).toBe(DEFAULT_CACHE_MS);
            expect(DEFAULT_CACHE_MS).toBe(1800000);
        });

        it("gives a service not in the list the default", () => {
            withCache(
                { default: 3600, services: { Communications: 21600 } },
                undefined
            );
            expect(cacheMs("Immunization")).toBe(3600000);
        });

        it("matches the service name without regard to case", () => {
            withCache({ services: { communications: 21600 } }, undefined);
            expect(cacheMs("Communications")).toBe(21600000);
        });

        it("raises anything under five minutes to five minutes, once warned", () => {
            const warn = jest
                .spyOn(logger, "warn")
                .mockImplementation(() => undefined);
            expect(MIN_CACHE_MS).toBe(300000);
            withCache({ default: 0 }, undefined);
            expect(cacheMs()).toBe(MIN_CACHE_MS);
            withCache({ services: { Communications: 299 } }, undefined);
            expect(cacheMs()).toBe(MIN_CACHE_MS);
            expect(cacheMs()).toBe(MIN_CACHE_MS);
            expect(warn).toHaveBeenCalledTimes(2);
            expect(warn).toHaveBeenCalledWith(
                "Cache time for Communications is 299s, under the 300s minimum: using 300s"
            );
            withCache({ services: { Communications: 300 } }, undefined);
            expect(cacheMs()).toBe(300000);
            expect(warn).toHaveBeenCalledTimes(2);
        });

        it("skips values it can't use", () => {
            withCache(
                {
                    default: 3600,
                    services: { Communications: -1 },
                },
                { default: "soon" } as never
            );
            expect(cacheMs()).toBe(3600000);
        });
    });
});
