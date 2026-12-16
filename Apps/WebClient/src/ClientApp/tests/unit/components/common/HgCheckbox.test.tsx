import { describe, expect, it, jest } from "@jest/globals";

import { HgCheckbox } from "@/components/common/HgCheckbox";
import { isChecked, isDisabled, press, render, screen } from "@/test/ui";

describe("HgCheckbox", () => {
    it("reports the opposite value on press and exposes the checked state", async () => {
        const onChange = jest.fn();
        await render(
            <HgCheckbox
                checked={false}
                onChange={onChange}
                label="I agree"
                testID="cb"
            />
        );
        expect(isChecked(screen.getByTestId("cb"))).toBe(false);
        await press(screen.getByTestId("cb"));
        expect(onChange).toHaveBeenCalledWith(true);
    });

    it("shows error messages under the row and respects disabled", async () => {
        const onChange = jest.fn();
        await render(
            <HgCheckbox
                checked
                onChange={onChange}
                label="Terms"
                disabled
                errorMessages={["You must accept"]}
                testID="cb"
            />
        );
        expect(screen.getByText("You must accept")).toBeTruthy();
        expect(isChecked(screen.getByTestId("cb"))).toBe(true);
        expect(isDisabled(screen.getByTestId("cb"))).toBe(true);
        await press(screen.getByTestId("cb"));
        expect(onChange).not.toHaveBeenCalled();
    });
});
