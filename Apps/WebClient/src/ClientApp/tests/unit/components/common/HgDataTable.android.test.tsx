import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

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
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("the loading skeleton is a status region that says Loading", async () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        await render(<HgDataTable loading items={items} fields={fields} />);
        expect(
            screen.getByTestId("table-skeleton-loader").props
                .accessibilityLiveRegion
        ).toBe("polite");
        expect(say).not.toHaveBeenCalled();
    });
});
