import { afterEach, describe, expect, it } from "@jest/globals";

import type { CacheConfiguration } from "@/models/configData";
import { selectCacheMs, useConfigStore } from "@/stores/config.store";
import { configFixture } from "@/test/fixtures";

const state = () => useConfigStore.getState();

describe("mobile configuration", () => {
    afterEach(() => {
        useConfigStore.setState({ config: undefined });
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

        it("reads only webClient.cache", () => {
            withCache(
                { default: 3600, services: { Communications: 21600 } },
                { default: 600, services: { Communications: 360 } }
            );
            expect(cacheMs()).toBe(21600000);
            expect(cacheMs("Immunization")).toBe(3600000);
        });
    });
});
