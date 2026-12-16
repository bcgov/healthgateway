import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Pressable } from "react-native";

import { AppText } from "@/components/common/AppText";
import { LoadingOverlay, LoadingScope } from "@/components/site/LoadingOverlay";
import { useConfigStore } from "@/stores/config.store";
import { useLoadingStore } from "@/stores/loading.store";
import { configFixture, updateStores } from "@/test/fixtures";
import { render, screen } from "@/test/ui";

// this build is 57 (an update is required when the configuration asks for more)
jest.mock("expo-constants", () => ({
    __esModule: true,
    default: { expoConfig: { version: "3.0.0", extra: { build: 57 } } },
}));

const page = (
    <>
        <LoadingScope>
            <AppText>Page</AppText>
            <Pressable
                testID="btn"
                accessibilityRole="button"
                onPress={() => undefined}
            >
                <AppText>Go</AppText>
            </Pressable>
        </LoadingScope>
        <LoadingOverlay />
    </>
);

describe("LoadingOverlay", () => {
    afterEach(() =>
        updateStores(() => {
            useLoadingStore.setState({ requests: {} });
            useConfigStore.setState({ config: undefined, status: "idle" });
        })
    );

    it("steps aside while an update is required, so a load still running can't cover the Update button", async () => {
        await render(page);
        updateStores(() => useLoadingStore.getState().show("a", "Fetching"));
        expect(screen.getByTestId("loadingOverlay")).toBeTruthy();
        updateStores(() =>
            useConfigStore.setState({
                config: {
                    ...configFixture,
                    webClient: {
                        ...configFixture.webClient,
                        mobile: {
                            ...configFixture.webClient.mobile,
                            minimumBuild: 300,
                        },
                    },
                },
                status: "loaded",
            })
        );
        expect(screen.queryByTestId("loadingOverlay")).toBeNull();
    });
});
