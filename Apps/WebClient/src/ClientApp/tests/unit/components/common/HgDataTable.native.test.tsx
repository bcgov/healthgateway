import { describe, expect, it } from "@jest/globals";

import { HgDataTable } from "@/components/common/HgDataTable";
import type { ReportField } from "@/models/report";
import { render, screen } from "@/test/ui";

const fields: ReportField[] = [
    { key: "name", title: "Name", tdTestID: "nameItem", thTestID: "nameTitle" },
    { key: "due", title: "Due", tdTestID: "dueItem" },
];
const items = [
    { name: "Tetanus", due: "2025-Jan-01" },
    { name: "Shingles", due: "2027-Jun-30" },
];

describe("HgDataTable (HgDataTableComponent.vue port)", () => {
    it("names the table for the screen reader; cells carry their column name and the header cells are headings", async () => {
        await render(
            <HgDataTable
                testID="t"
                caption="Immunization schedule"
                items={items}
                fields={fields}
            />
        );
        expect(screen.getByText("Immunization schedule")).toBeTruthy();
        expect(screen.getByLabelText("Name: Tetanus")).toBeTruthy();
        expect(screen.getByLabelText("Due: 2027-Jun-30")).toBeTruthy();
        expect(screen.getByText("Name").props.accessibilityRole as string).toBe(
            "header"
        );
    });

    // NativeWind classes compile away on web; the native test renderer keeps them
    it("left-aligns the headers and cells by default", async () => {
        await render(<HgDataTable testID="t" items={items} fields={fields} />);
        for (const text of ["Name", "Tetanus"]) {
            expect(String(screen.getByText(text).props.className)).not.toMatch(
                /\btext-(center|right)\b/
            );
        }
    });
});
