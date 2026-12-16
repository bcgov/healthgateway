import { describe, expect, it, jest } from "@jest/globals";

import { HgChip } from "@/components/common/HgChip";
import { pressKey, render, screen } from "@/test/ui";

describe("HgChip (v-chip port)", () => {
    it("Space toggles a selectable chip once, as Enter does", async () => {
        const onPress = jest.fn();
        await render(
            <HgChip selected onPress={onPress} testID="chip">
                Medications
            </HgChip>
        );
        await pressKey(screen.getByTestId("chip"), " ");
        expect(onPress).toHaveBeenCalledTimes(1);
        await pressKey(screen.getByTestId("chip"), "Enter");
        expect(onPress).toHaveBeenCalledTimes(2);
    });
});
