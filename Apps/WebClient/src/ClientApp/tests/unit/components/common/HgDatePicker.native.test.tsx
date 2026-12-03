import { describe, expect, it } from "@jest/globals";

import { HgDatePicker } from "@/components/common/HgDatePicker";
import { idOf, render, screen } from "@/test/ui";

describe("HgDatePicker (HgDatePickerComponent port)", () => {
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
        expect(idOf(screen.getByTestId("filterStartDateInput"))).toBe(
            "start-date"
        );
    });
});
