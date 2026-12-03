import { afterEach, describe, expect, it } from "@jest/globals";

import {
    selectFeatureToggles,
    selectIdentityProviders,
    selectIsOffline,
    useConfigStore,
} from "@/stores/config.store";
import { configFixture, resetStores } from "@/test/fixtures";

const withOffline = (
    offline: NonNullable<typeof configFixture.webClient.offlineMode> | null,
    clientIP?: string
) =>
    useConfigStore.setState({
        config: {
            ...configFixture,
            webClient: {
                ...configFixture.webClient,
                offlineMode: offline,
                clientIP,
            },
        },
    });

describe("config store selectors", () => {
    afterEach(resetStores);

    it("is offline with no configuration and online with no offline mode", () => {
        expect(selectIsOffline(useConfigStore.getState())).toBe(true);
        withOffline(null);
        expect(selectIsOffline(useConfigStore.getState())).toBe(false);
    });

    it("is offline inside the window unless the client IP is whitelisted", () => {
        withOffline(
            {
                startDateTime: "2000-01-01T00:00:00Z",
                message: "Down",
                whitelist: [],
            },
            "1.1.1.1"
        );
        expect(selectIsOffline(useConfigStore.getState())).toBe(true);
        withOffline(
            {
                startDateTime: "2000-01-01T00:00:00Z",
                message: "Down",
                whitelist: ["1.1.1.1"],
            },
            "1.1.1.1"
        );
        expect(selectIsOffline(useConfigStore.getState())).toBe(false);
    });

    it("is online before the window starts or after it ends", () => {
        withOffline({
            startDateTime: "2099-01-01T00:00:00Z",
            message: "Soon",
            whitelist: [],
        });
        expect(selectIsOffline(useConfigStore.getState())).toBe(false);
        withOffline({
            startDateTime: "2000-01-01T00:00:00Z",
            endDateTime: "2000-01-02T00:00:00Z",
            message: "Past",
            whitelist: [],
        });
        expect(selectIsOffline(useConfigStore.getState())).toBe(false);
    });

    it("exposes identity providers and feature toggles", () => {
        expect(selectIdentityProviders(useConfigStore.getState())).toEqual([]);
        // stable reference without a configuration (a fresh [] would loop subscribed components)
        expect(selectIdentityProviders(useConfigStore.getState())).toBe(
            selectIdentityProviders(useConfigStore.getState())
        );
        useConfigStore.setState({ config: configFixture });
        expect(selectIdentityProviders(useConfigStore.getState())[0].id).toBe(
            "bcsc"
        );
        expect(
            selectFeatureToggles(useConfigStore.getState())?.dependents.enabled
        ).toBe(true);
    });
});
