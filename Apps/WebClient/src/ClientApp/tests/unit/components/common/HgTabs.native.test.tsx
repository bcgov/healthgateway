import { describe, expect, it } from "@jest/globals";

import { HgTabs } from "@/components/common/HgTabs";
import { render, screen } from "@/test/ui";

describe("HgTabs (v-tabs)", () => {
    // NativeWind classes compile away on web; the native test renderer keeps them
    it("shows sentence-case labels with 0.1px letter-spacing", async () => {
        await render(
            <HgTabs
                value={0}
                onChange={() => undefined}
                tabs={[{ value: 0, title: "One", testID: "tab-one" }]}
            />
        );
        const label = screen.getByText("One");
        expect(label.props.className).not.toMatch(/\buppercase\b/);
        expect(label.props.className).toContain("tracking-[0.1px]");
    });
});
