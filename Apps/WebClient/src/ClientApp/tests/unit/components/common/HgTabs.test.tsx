import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { AppText } from "@/components/common/AppText";
import { HgTabPanel, HgTabs } from "@/components/common/HgTabs";
import { tabBackgroundClass } from "@/components/common/HgTabs.shared";
import { isDisabled, press, render, screen } from "@/test/ui";

function Example({ onPressTwo }: { onPressTwo: () => void }) {
    const [value, setValue] = useState(0);
    return (
        <>
            <HgTabs
                value={value}
                onChange={setValue}
                tabs={[
                    { value: 0, title: "One", testID: "tab-one" },
                    {
                        value: 1,
                        title: "Two",
                        testID: "tab-two",
                        onPress: onPressTwo,
                    },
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
    it("mounts a panel's content the first time it is shown, and runs the tab's press", async () => {
        const onPressTwo = jest.fn();
        await render(<Example onPressTwo={onPressTwo} />);
        expect(screen.getByText("first")).toBeTruthy();
        expect(screen.queryByText("second")).toBeNull();
        await press(screen.getByTestId("tab-two"));
        expect(onPressTwo).toHaveBeenCalled();
        expect(screen.getByText("second")).toBeTruthy();
    });

    it("a disabled tab cannot be selected", async () => {
        await render(<Example onPressTwo={() => undefined} />);
        expect(isDisabled(screen.getByTestId("tab-off"))).toBe(true);
        await press(screen.getByTestId("tab-off"));
        expect(screen.getByText("first")).toBeTruthy();
    });
});

// jsdom can't apply :hover or :active, so the highlight colour itself is checked in the running app
describe("tabBackgroundClass", () => {
    it("an inactive tab on the card header highlights to the selected tab's surface", () => {
        expect(tabBackgroundClass(false, true)).toBe(
            "hover:bg-surface active:bg-surface"
        );
    });

    it("an inactive tab already on the surface highlights to surface-hover", () => {
        expect(tabBackgroundClass(false, false)).toBe(
            "hover:bg-surface-hover active:bg-surface-hover"
        );
    });

    it("the selected tab sits on the surface only on the card header, and doesn't highlight", () => {
        expect(tabBackgroundClass(true, true)).toBe("bg-surface");
        expect(tabBackgroundClass(true, false)).toBe("");
    });

    it("a disabled tab doesn't highlight", () => {
        expect(tabBackgroundClass(false, true, true)).toBe("");
        expect(tabBackgroundClass(false, false, true)).toBe("");
    });
});
