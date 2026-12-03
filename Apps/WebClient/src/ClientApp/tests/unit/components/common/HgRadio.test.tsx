import { describe, expect, it, jest } from "@jest/globals";

import { HgRadio } from "@/components/common/HgRadio";
import { isChecked, press, render, screen } from "@/test/ui";

describe("HgRadio", () => {
    it("exposes the radio role with its state and description, and selects on press", async () => {
        const onSelect = jest.fn();
        await render(
            <HgRadio
                selected={false}
                onSelect={onSelect}
                label="System"
                description="Follows the device"
                testID="radio"
            />
        );
        expect(isChecked(screen.getByTestId("radio"))).toBe(false);
        expect(
            screen.getByLabelText("System. Follows the device")
        ).toBeTruthy();
        await press(screen.getByTestId("radio"));
        expect(onSelect).toHaveBeenCalledTimes(1);
    });
});
