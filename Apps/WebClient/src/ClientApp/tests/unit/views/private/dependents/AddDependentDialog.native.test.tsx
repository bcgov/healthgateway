import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { StyleSheet } from "react-native";

import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn } from "@/test/fixtures";
import { inAct, press, render, screen, type UiElement } from "@/test/ui";
import { AddDependentDialog } from "@/views/private/dependents/AddDependentDialog";

// whether something around the element pads it clear of the test root's 47pt status bar
function clearOfStatusBar(el: UiElement) {
    for (let node = el.parent; node; node = node.parent) {
        const style = StyleSheet.flatten(
            (node.props as { style?: never }).style
        ) as { paddingTop?: number } | undefined;
        if (style?.paddingTop === 47) {
            return true;
        }
    }
    return false;
}

async function openDialog(width: number) {
    setBreakpoint(width);
    await render(<AddDependentDialog onSubmit={() => undefined} />);
    await press(screen.getByTestId("add-dependent-button"));
    return screen.getByText("Dependent Registration");
}

describe("AddDependentDialog on iOS and Android", () => {
    beforeEach(() => {
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
    });

    it("fills the screen under 960pt wide, below the status bar", async () => {
        expect(clearOfStatusBar(await openDialog(430))).toBe(true);
    });

    it("stays a centred card on wider windows", async () => {
        expect(clearOfStatusBar(await openDialog(1366))).toBe(false);
    });

    it("opens with no errors after closing with the cursor in a field, which blurs as the dialog goes", async () => {
        await openDialog(430);
        const { onBlur } = screen.getByTestId("dependent-first-name-input")
            .props as { onBlur: () => void };
        await press(screen.getByTestId("cancel-dependent-registration-btn"));
        await inAct(onBlur);
        await press(screen.getByTestId("add-dependent-button"));
        expect(
            screen.queryByTestId("dependent-first-name-input-error")
        ).toBeNull();
    });
});
