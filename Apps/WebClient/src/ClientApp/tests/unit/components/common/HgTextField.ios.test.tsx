import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Dimensions, StyleSheet } from "react-native";

import { HgTextField } from "@/components/common/HgTextField";
import { render, screen } from "@/test/ui";

describe("HgTextField", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("multiline numberOfLines is a minimum height (24px a line, scaled with the text, plus padding)", async () => {
        // React Native's Jest setup reports a fontScale of 2 unless told otherwise
        jest.spyOn(Dimensions, "get").mockReturnValue({
            width: 390,
            height: 844,
            scale: 3,
            fontScale: 1.5,
        });
        await render(
            <HgTextField
                accessibilityLabel="Note"
                value=""
                onChangeText={() => undefined}
                multiline
                numberOfLines={3}
            />
        );
        expect(
            (
                StyleSheet.flatten(
                    screen.getByLabelText("Note").props.style as never
                ) as { minHeight?: number } | undefined
            )?.minHeight
        ).toBe(132);
    });
});
