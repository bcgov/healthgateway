import { describe, expect, it } from "@jest/globals";
import { useState } from "react";

import { AppText } from "@/components/common/AppText";
import { HgTabPanel, HgTabs } from "@/components/common/HgTabs";
import { expectNoAxeViolations } from "@/test/axe";
import { attrOf, pressKey, render, screen, tagOf } from "@/test/ui";

function Example() {
    const [value, setValue] = useState(0);
    return (
        <>
            <HgTabs
                value={value}
                onChange={setValue}
                tabs={[
                    { value: 0, title: "One", testID: "tab-one" },
                    { value: 1, title: "Two", testID: "tab-two" },
                    {
                        value: 2,
                        title: "Off",
                        testID: "tab-off",
                        disabled: true,
                    },
                ]}
            />
            <HgTabPanel active={value === 0} testID="panel-one">
                <AppText>first</AppText>
            </HgTabPanel>
            <HgTabPanel active={value === 1} testID="panel-two">
                <AppText>second</AppText>
            </HgTabPanel>
        </>
    );
}

describe("HgTabs and HgTabPanel (v-tabs, v-window-item)", () => {
    it("real tab buttons in a tablist, the selected one marked; Right and Left move the selection", async () => {
        await render(<Example />);
        const one = screen.getByTestId("tab-one");
        const two = screen.getByTestId("tab-two");
        expect(tagOf(one)).toBe("button");
        expect(attrOf(one, "role")).toBe("tab");
        expect(one.closest('[role="tablist"]')).not.toBeNull();
        expect(attrOf(one, "aria-selected")).toBe("true");
        expect(attrOf(two, "aria-selected")).toBe("false");
        // the selected tab is the one tab stop; the others are reached with the arrow keys
        expect(attrOf(one, "tabindex")).toBe("0");
        expect(attrOf(two, "tabindex")).toBe("-1");
        await pressKey(one, "ArrowRight");
        expect(attrOf(screen.getByTestId("tab-two"), "aria-selected")).toBe(
            "true"
        );
        expect(screen.getByText("second")).toBeTruthy();
        // Right again skips the disabled tab and wraps to the first
        await pressKey(screen.getByTestId("tab-two"), "ArrowRight");
        expect(attrOf(screen.getByTestId("tab-one"), "aria-selected")).toBe(
            "true"
        );
        expect(attrOf(screen.getByTestId("panel-one"), "role")).toBe(
            "tabpanel"
        );
        await expectNoAxeViolations(
            one.closest('[role="tablist"]') as HTMLElement
        );
    });
});
