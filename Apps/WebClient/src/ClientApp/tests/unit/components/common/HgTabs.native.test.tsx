import { describe, expect, it } from "@jest/globals";

import { HgTabs } from "@/components/common/HgTabs";
import { render, screen } from "@/test/ui";

describe("HgTabs (v-tabs)", () => {
    // NativeWind classes compile away on web; the native test renderer keeps them
    it("spaces the uppercase labels 1.25px apart, as `.v-tab.text-uppercase` (healthgateway d7ab5c429)", async () => {
        await render(
            <HgTabs
                value={0}
                onChange={() => undefined}
                tabs={[{ value: 0, title: "One", testID: "tab-one" }]}
            />
        );
        const label = screen.getByText("One");
        expect(label.props.className).toMatch(/\buppercase\b/);
        expect(label.props.className).toContain("tracking-[1.25px]");
    });
});
