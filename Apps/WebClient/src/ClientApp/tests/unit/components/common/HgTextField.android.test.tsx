import { describe, expect, it } from "@jest/globals";
import { StyleSheet } from "react-native";

import { HgTextField } from "@/components/common/HgTextField";
import { render, screen } from "@/test/ui";

describe("HgTextField", () => {
    it("numberOfLines is left to the platform, without a minimum height", async () => {
        await render(
            <HgTextField
                accessibilityLabel="Note"
                value=""
                onChangeText={() => undefined}
                multiline
                numberOfLines={3}
            />
        );
        const input = screen.getByLabelText("Note");
        expect(
            (
                StyleSheet.flatten(input.props.style as never) as
                    { minHeight?: number } | undefined
            )?.minHeight
        ).toBeUndefined();
        expect(input.props.numberOfLines).toBe(3);
    });
});
