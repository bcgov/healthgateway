import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { SpecialAuthorityRequestTimelineEntry } from "@/models/timeline/specialAuthorityRequestTimelineEntry";
import { TimelineFilterBuilder } from "@/models/timeline/timelineFilter";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn } from "@/test/fixtures";
import { press, render, screen, textOf } from "@/test/ui";
import { SpecialAuthorityRequestEntry } from "@/views/private/timeline/entries/SpecialAuthorityRequestEntry";

const model = {
    drugName: "OZEMPIC",
    requestStatus: "Approved",
    requestedDate: "2024-01-10",
    prescriberFirstName: "Ada",
    prescriberLastName: "Lovelace",
    effectiveDate: "2024-01-15",
    referenceNumber: "SA-1",
};

describe("SpecialAuthorityRequestEntry (SpecialAuthorityRequestTimelineComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("drug name and status in the header; prescriber, reference and dates (yyyy-MM-dd, N/A when missing) in the details", async () => {
        const entry = new SpecialAuthorityRequestTimelineEntry(model);
        expect(
            entry.matchesFilter(
                TimelineFilterBuilder.create().withKeyword("lovelace").build()
            )
        ).toBe(true);
        await render(
            <SpecialAuthorityRequestEntry entry={entry} hdid="HDID1" />
        );
        expect(
            textOf(screen.getByTestId("specialauthorityrequestTitle"))
        ).toContain("2024-Jan-10");
        expect(textOf(screen.getByTestId("entryCardDetailsSubtitle"))).toBe(
            "Status: Approved"
        );
        expect(screen.queryByTestId("medicationPractitioner")).toBeNull();
        await press(screen.getByLabelText(/OZEMPIC/));
        expect(textOf(screen.getByTestId("medicationPractitioner"))).toBe(
            "Prescriber Name: Ada Lovelace"
        );
        expect(screen.getByText("2024-01-15")).toBeTruthy();
        expect(screen.getByText("N/A")).toBeTruthy();
    });
});
