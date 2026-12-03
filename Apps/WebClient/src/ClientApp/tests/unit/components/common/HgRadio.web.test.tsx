import { describe, expect, it, jest } from "@jest/globals";

import { HgRadio } from "@/components/common/HgRadio";
import { pressKey, render, screen } from "@/test/ui";

describe("HgRadio", () => {
    it("Space selects it once, as Enter does", async () => {
        const onSelect = jest.fn();
        await render(
            <HgRadio
                selected={false}
                onSelect={onSelect}
                label="On"
                testID="radio"
            />
        );
        await pressKey(screen.getByTestId("radio"), " ");
        expect(onSelect).toHaveBeenCalledTimes(1);
        await pressKey(screen.getByTestId("radio"), "Enter");
        expect(onSelect).toHaveBeenCalledTimes(2);
    });
});
