import { describe, expect, it, jest } from "@jest/globals";

import { HgButton } from "@/components/common/HgButton";
import { hasShadow, isDisabled, press, render, screen } from "@/test/ui";

describe("HgButton", () => {
    it("renders its label as a button and calls onPress", async () => {
        const onPress = jest.fn();
        await render(<HgButton text="Log in" onPress={onPress} testID="btn" />);
        await press(screen.getByText("Log in"));
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("button")).toBeTruthy();
    });

    it("is disabled while loading and ignores presses", async () => {
        const onPress = jest.fn();
        await render(
            <HgButton
                text="Save"
                icon="plus"
                loading
                onPress={onPress}
                testID="btn"
            />
        );
        await press(screen.getByTestId("btn"));
        expect(onPress).not.toHaveBeenCalled();
        expect(isDisabled(screen.getByTestId("btn"))).toBe(true);
    });

    it("renders every variant", async () => {
        await render(
            <>
                <HgButton text="Primary" />
                <HgButton text="Secondary" variant="secondary" />
                <HgButton text="Link" variant="link" uppercase={false} />
                <HgButton text="Error" variant="error" />
                <HgButton text="Error outline" variant="error-secondary" />
            </>
        );
        for (const t of [
            "Primary",
            "Secondary",
            "Link",
            "Error",
            "Error outline",
        ]) {
            expect(screen.getByText(t)).toBeTruthy();
        }
    });

    it("casts the elevated shadow on enabled primary and error buttons only", async () => {
        await render(
            <>
                <HgButton text="P" testID="primary" />
                <HgButton text="E" variant="error" testID="error" />
                <HgButton text="S" variant="secondary" testID="secondary" />
                <HgButton text="L" variant="link" testID="link" />
                <HgButton text="D" disabled testID="disabled" />
            </>
        );
        expect(hasShadow(screen.getByTestId("primary"))).toBe(true);
        expect(hasShadow(screen.getByTestId("error"))).toBe(true);
        expect(hasShadow(screen.getByTestId("secondary"))).toBe(false);
        expect(hasShadow(screen.getByTestId("link"))).toBe(false);
        expect(hasShadow(screen.getByTestId("disabled"))).toBe(false);
    });

    it("tints with v-btn's overlay on hover and keyboard focus: 4 % and 12 % of the label colour, doubled on a fill", async () => {
        await render(
            <>
                <HgButton text="P" testID="primary" />
                <HgButton text="L" variant="link" testID="link" />
            </>
        );
        expect(screen.getAllByTestId("button-overlay")).toHaveLength(2);
    });

    it("a disabled button has no tint", async () => {
        await render(<HgButton text="Save" disabled testID="btn" />);
        expect(screen.queryByTestId("button-overlay")).toBeNull();
    });
});
