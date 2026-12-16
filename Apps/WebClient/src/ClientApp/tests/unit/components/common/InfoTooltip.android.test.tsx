import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Dimensions, StyleSheet } from "react-native";

import { InfoTooltip } from "@/components/common/InfoTooltip";
import { press, render, screen } from "@/test/ui";

const renderOpen = async (maxWidth?: number) => {
    await render(
        <InfoTooltip
            testID="tip"
            tooltipTestID="tip-popover"
            text="A"
            maxWidth={maxWidth}
        />
    );
    await press(screen.getByTestId("tip"));
};

const contentWidth = () =>
    (
        StyleSheet.flatten(
            screen.getByTestId("tip-popover").props.style as never
        ) as { maxWidth?: number }
    ).maxWidth;

describe("InfoTooltip", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("keeps the text within Material's 320dp rich tooltip, its maxWidth and half the window", async () => {
        await renderOpen();
        expect(contentWidth()).toBe(288);
        await renderOpen(200);
        expect(contentWidth()).toBe(200);
        // a 360dp-wide phone
        jest.spyOn(Dimensions, "get").mockReturnValue({
            width: 360,
            height: 800,
            scale: 3,
            fontScale: 1,
        });
        await renderOpen();
        expect(contentWidth()).toBe(148);
    });
});
