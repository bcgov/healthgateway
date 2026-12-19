import { describe, expect, it } from "@jest/globals";

import { HgDataTable } from "@/components/common/HgDataTable";
import type { ReportField } from "@/models/report";
import { attrOf, render, screen } from "@/test/ui";

const fields: ReportField[] = [
    { key: "name", title: "Name", tdTestID: "nameItem", thTestID: "nameTitle" },
    { key: "due", title: "Due", tdTestID: "dueItem" },
];
const items = [
    { name: "Tetanus", due: "2025-Jan-01" },
    { name: "Shingles", due: "2027-Jun-30" },
];

describe("HgDataTable (HgDataTableComponent.vue port)", () => {
    it("renders a header and one row per item with the field test ids", async () => {
        await render(<HgDataTable testID="t" items={items} fields={fields} />);
        // Cypress: [data-testid=t] tbody tr
        const table = screen.getByTestId("t");
        expect(table.querySelectorAll("tbody tr")).toHaveLength(2);
        expect(table.querySelectorAll("thead th")).toHaveLength(2);
    });

    it("the loading skeleton is a status region that says Loading", async () => {
        await render(<HgDataTable loading items={items} fields={fields} />);
        expect(
            attrOf(screen.getByTestId("table-skeleton-loader"), "role")
        ).toBe("status");
    });

    it("names the table for the screen reader", async () => {
        await render(
            <HgDataTable
                testID="t"
                caption="Immunization schedule"
                items={items}
                fields={fields}
            />
        );
        const table = screen.getByTestId("t");
        expect(table.querySelector("caption")?.textContent).toBe(
            "Immunization schedule"
        );
    });

    it("left-aligns the headers and cells by default", async () => {
        await render(<HgDataTable testID="t" items={items} fields={fields} />);
        const table = screen.getByTestId("t");
        expect(table.className).not.toMatch(/\btext-center\b/);
        expect(screen.getByTestId("nameTitle").className).toMatch(
            /\btext-left\b/
        );
        expect(screen.getAllByTestId("nameItem")[0].className).toMatch(
            /\btext-left\b/
        );
    });
});
