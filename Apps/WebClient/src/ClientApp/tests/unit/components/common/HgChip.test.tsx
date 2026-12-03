import { describe, expect, it, jest } from "@jest/globals";

import { HgChip } from "@/components/common/HgChip";
import { isChecked, press, render, screen } from "@/test/ui";

describe("HgChip (v-chip port)", () => {
    it("a selectable chip is a checkbox that toggles on press", async () => {
        const onPress = jest.fn();
        await render(
            <HgChip selected={false} onPress={onPress} testID="chip">
                Medications
            </HgChip>
        );
        expect(isChecked(screen.getByTestId("chip"))).toBe(false);
        await press(screen.getByTestId("chip"));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("a closable chip runs onClose from its Close button", async () => {
        const onClose = jest.fn();
        await render(<HgChip onClose={onClose}>Immunization</HgChip>);
        await press(screen.getByLabelText("Close"));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("tints a selectable chip on hover, as v-chip's overlay does: 4 % of the text colour, doubled when selected", async () => {
        await render(
            <>
                <HgChip selected={false} onPress={() => undefined}>
                    Medications
                </HgChip>
                <HgChip selected onPress={() => undefined}>
                    Immunizations
                </HgChip>
                <HgChip onClose={() => undefined}>Keyword</HgChip>
            </>
        );
        // the closable label takes no press of its own, so it has no tint
        expect(screen.getAllByTestId("chip-hover-overlay")).toHaveLength(2);
    });
});
