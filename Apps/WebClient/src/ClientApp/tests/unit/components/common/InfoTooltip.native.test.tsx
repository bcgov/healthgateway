import { describe, expect, it } from "@jest/globals";

import { InfoTooltip } from "@/components/common/InfoTooltip";
import { useAppLockStore } from "@/stores/appLock.store";
import { updateStores } from "@/test/fixtures";
import { press, render, screen, settle, waitFor } from "@/test/ui";

describe("InfoTooltip (InfoTooltipComponent.vue port)", () => {
    it("is a button named More information, or what the caller says it explains", async () => {
        await render(<InfoTooltip testID="tip" text="Ranges differ" />);
        const button = screen.getByTestId("tip");
        expect(button.props.accessibilityRole).toBe("button");
        expect(button.props.accessibilityLabel).toBe("More information");
        await render(
            <InfoTooltip
                testID="tip"
                text="Ranges differ"
                accessibilityLabel="More information about the test status"
            />
        );
        expect(screen.getByTestId("tip").props.accessibilityLabel).toBe(
            "More information about the test status"
        );
    });

    it("a press opens the tooltip text", async () => {
        await render(
            <InfoTooltip
                testID="tip"
                tooltipTestID="tip-popover"
                text="Ranges differ"
            />
        );
        expect(screen.queryByTestId("tip-popover")).toBeNull();
        await press(screen.getByTestId("tip"));
        await waitFor(() =>
            expect(screen.getByText("Ranges differ")).toBeTruthy()
        );
    });

    it("locking closes it, and it stays closed after unlocking", async () => {
        await render(
            <InfoTooltip
                testID="tip"
                tooltipTestID="tip-popover"
                text="Ranges differ"
            />
        );
        await press(screen.getByTestId("tip"));
        expect(screen.getByTestId("tip-popover")).toBeTruthy();
        updateStores(() => useAppLockStore.setState({ locked: true }));
        await settle();
        expect(screen.queryByTestId("tip-popover")).toBeNull();
        updateStores(() => useAppLockStore.setState({ locked: false }));
        await settle();
        expect(screen.queryByTestId("tip-popover")).toBeNull();
    });
});
