import { describe, expect, it, jest } from "@jest/globals";
import { act } from "@testing-library/react";

import { HgCheckbox } from "@/components/common/HgCheckbox";
import { attrOf, pressKey, render, screen } from "@/test/ui";

describe("HgCheckbox", () => {
    it("the input over the box can be clicked, and toggles once", async () => {
        const onChange = jest.fn();
        await render(
            <HgCheckbox
                checked={false}
                onChange={onChange}
                label="I agree"
                testID="cb"
            />
        );
        const input = screen
            .getByTestId("cb")
            .querySelector("input") as HTMLInputElement;
        expect(input.style.pointerEvents).not.toBe("none");
        await act(async () => input.click());
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(true);
    });

    it("Space toggles it once, as Enter does, and neither does anything while disabled", async () => {
        const onChange = jest.fn();
        await render(
            <HgCheckbox
                checked={false}
                onChange={onChange}
                label="I agree"
                testID="cb"
            />
        );
        await pressKey(screen.getByTestId("cb"), " ");
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(true);
        await pressKey(screen.getByTestId("cb"), "Enter");
        expect(onChange).toHaveBeenCalledTimes(2);
        await render(
            <HgCheckbox
                checked
                onChange={onChange}
                label="I agree"
                disabled
                testID="cb"
            />
        );
        await pressKey(screen.getByTestId("cb"), " ");
        await pressKey(screen.getByTestId("cb"), "Enter");
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("its error messages describe the box", async () => {
        await render(
            <HgCheckbox
                checked={false}
                onChange={() => undefined}
                label="Terms"
                errorMessages={["You must accept"]}
                testID="cb"
            />
        );
        const box = screen.getByTestId("cb");
        expect(attrOf(box, "aria-invalid")).toBe("true");
        const messages = document.getElementById(
            attrOf(box, "aria-describedby")!
        );
        expect(messages?.textContent).toBe("You must accept");
        await render(
            <HgCheckbox
                checked
                onChange={() => undefined}
                label="Terms"
                testID="cb"
            />
        );
        expect(
            attrOf(screen.getByTestId("cb"), "aria-invalid")
        ).toBeUndefined();
    });
});
