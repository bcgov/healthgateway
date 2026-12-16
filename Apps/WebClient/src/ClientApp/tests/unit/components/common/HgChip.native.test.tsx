import { describe, expect, it } from "@jest/globals";

import { HgChip } from "@/components/common/HgChip";
import { render, screen } from "@/test/ui";

describe("HgChip (v-chip port)", () => {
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
        // NativeWind classes compile away on web; the native test renderer keeps them
        const [outlined, selected] = screen
            .getAllByTestId("chip-hover-overlay")
            .map((el) => String(el.props.className));
        expect(outlined).toContain("bg-primary group-hover:opacity-[.04]");
        expect(selected).toContain("bg-on-primary group-hover:opacity-[.08]");
    });
});
