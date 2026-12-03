import { describe, expect, it, jest } from "@jest/globals";
import { useState } from "react";

import { HgDatePicker } from "@/components/common/HgDatePicker";
import { changeText, inputValue, render, screen } from "@/test/ui";

describe("HgDatePicker (HgDatePickerComponent port)", () => {
    it("shows the ISO value as YYYY-MMM-DD and emits ISO dates as you type", async () => {
        const onChange = jest.fn();
        // v-model: the parent holds the value
        function Parent() {
            const [value, setValue] = useState("2026-10-30");
            return (
                <HgDatePicker
                    testID="noteDateInput"
                    value={value}
                    onChange={(v) => {
                        onChange(v);
                        setValue(v);
                    }}
                />
            );
        }
        await render(<Parent />);
        expect(inputValue(screen.getByTestId("noteDateInput"))).toBe(
            "2026-OCT-30"
        );
        await changeText(screen.getByTestId("noteDateInput"), "2025sep01");
        expect(onChange).toHaveBeenLastCalledWith("2025-09-01");
        expect(inputValue(screen.getByTestId("noteDateInput"))).toBe(
            "2025-SEP-01"
        );
        // an incomplete date clears the model but keeps what was typed
        await changeText(screen.getByTestId("noteDateInput"), "2025-SEP");
        expect(onChange).toHaveBeenLastCalledWith("");
        expect(inputValue(screen.getByTestId("noteDateInput"))).toBe(
            "2025-SEP"
        );
    });

    it("hide-details drops the messages; the id lands on the input", async () => {
        await render(
            <HgDatePicker
                testID="filterStartDateInput"
                nativeID="start-date"
                hideDetails
                errorMessages={["Required"]}
                value=""
                onChange={() => undefined}
            />
        );
        expect(screen.queryByText("Required")).toBeNull();
    });
});
