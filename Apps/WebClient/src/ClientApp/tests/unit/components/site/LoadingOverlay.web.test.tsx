import { afterEach, describe, expect, it } from "@jest/globals";
import { Pressable } from "react-native";

import { AppText } from "@/components/common/AppText";
import { LoadingOverlay, LoadingScope } from "@/components/site/LoadingOverlay";
import { useLoadingStore } from "@/stores/loading.store";
import { updateStores } from "@/test/fixtures";
import { inAct, render, screen } from "@/test/ui";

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

    it("the page under it is inert and busy while loading, and the focus comes back afterwards", async () => {
        await render(page);
        const button = screen.getByTestId("btn");
        const scope = button.closest("[aria-busy]") as HTMLElement;
        expect(scope.getAttribute("aria-busy")).toBe("false");
        expect(scope.hasAttribute("inert")).toBe(false);
        await inAct(() => button.focus());
        expect(document.activeElement).toBe(button);
        updateStores(() => useLoadingStore.getState().show("a"));
        expect(scope.getAttribute("aria-busy")).toBe("true");
        expect(scope.hasAttribute("inert")).toBe(true);
        // a browser drops the focus from an inert subtree; jsdom does not, so do it here
        await inAct(() => button.blur());
        updateStores(() => useLoadingStore.getState().hide("a"));
        expect(scope.hasAttribute("inert")).toBe(false);
        expect(scope.getAttribute("aria-busy")).toBe("false");
        expect(document.activeElement).toBe(button);
    });
});
