import { afterEach, describe, expect, it } from "@jest/globals";
import { Platform, Pressable } from "react-native";

import { AppText } from "@/components/common/AppText";
import { LoadingOverlay, LoadingScope } from "@/components/site/LoadingOverlay";
import { useLoadingStore } from "@/stores/loading.store";
import { updateStores } from "@/test/fixtures";
import { attrOf, render, screen } from "@/test/ui";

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
        updateStores(() => useLoadingStore.setState({ requests: {} }))
    );

    it("is a status region saying what is loading, or Loading, while a request is registered", async () => {
        await render(page);
        expect(screen.queryByTestId("loadingOverlay")).toBeNull();
        updateStores(() => useLoadingStore.getState().show("a", "Fetching"));
        expect(screen.getByText("Fetching")).toBeTruthy();
        if (Platform.OS === "web") {
            expect(attrOf(screen.getByTestId("loadingStatus"), "role")).toBe(
                "status"
            );
        }
        updateStores(() => useLoadingStore.getState().show("b"));
        updateStores(() => useLoadingStore.getState().hide("a"));
        expect(screen.getByText("Loading")).toBeTruthy();
        updateStores(() => useLoadingStore.getState().hide("b"));
        expect(screen.queryByTestId("loadingOverlay")).toBeNull();
    });
});
