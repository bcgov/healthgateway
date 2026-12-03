import { describe, expect, it } from "@jest/globals";
import { Text } from "react-native";

import { HgDataTable } from "@/components/common/HgDataTable";
import type { ReportField } from "@/models/report";
import { render, screen, textOf } from "@/test/ui";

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
        expect(textOf(screen.getByTestId("nameTitle"))).toBe("Name");
        const cells = screen.getAllByTestId("nameItem");
        expect(cells.map(textOf)).toEqual(["Tetanus", "Shingles"]);
    });

    it("header and item slots replace the default cell content", async () => {
        await render(
            <HgDataTable
                items={items}
                fields={fields}
                renderHeader={{ due: () => <Text>When</Text> }}
                renderItem={{
                    due: (item, i) => <Text>{`${i}:${item.due}`}</Text>,
                }}
            />
        );
        expect(screen.getByText("When")).toBeTruthy();
        expect(screen.getByText("1:2027-Jun-30")).toBeTruthy();
    });

    it("shows the skeleton while loading", async () => {
        await render(<HgDataTable loading items={items} fields={fields} />);
        expect(screen.getByTestId("table-skeleton-loader")).toBeTruthy();
        expect(screen.queryByText("Tetanus")).toBeNull();
    });

    it("the loading skeleton is a status region that says Loading", async () => {
        await render(<HgDataTable loading items={items} fields={fields} />);
        expect(screen.getByText("Loading")).toBeTruthy();
    });
});
