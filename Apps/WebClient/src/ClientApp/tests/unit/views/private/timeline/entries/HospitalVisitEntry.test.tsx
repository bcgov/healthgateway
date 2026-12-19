import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { HospitalVisitTimelineEntry } from "@/models/timeline/hospitalVisitTimelineEntry";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn } from "@/test/fixtures";
import { press, render, screen, textOf } from "@/test/ui";
import { HospitalVisitEntry } from "@/views/private/timeline/entries/HospitalVisitEntry";

const visit = (overrides = {}) => ({
    encounterId: "h1",
    facility: "VGH",
    healthService: "Emergency",
    visitType: "Outpatient Visit",
    healthAuthority: "VCH",
    admitDateTime: "2024-02-01T08:30:00",
    endDateTime: "",
    provider: "Dr X",
    ...overrides,
});

describe("HospitalVisitEntry (HospitalVisitTimelineComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("an outpatient visit: facility and visit type; location, provider and date tips; discharge not available", async () => {
        await render(
            <HospitalVisitEntry
                entry={new HospitalVisitTimelineEntry(visit())}
                hdid="HDID1"
            />
        );
        expect(textOf(screen.getByTestId("entryCardDetailsTitle"))).toBe("VGH");
        expect(textOf(screen.getByTestId("entryCardDetailsSubtitle"))).toBe(
            "Outpatient Visit"
        );
        await press(screen.getByLabelText(/VGH/));
        expect(textOf(screen.getByTestId("hospital-visit-date"))).toContain(
            "Visit Date: 2024-Feb-01, 8:30"
        );
        expect(
            textOf(screen.getByTestId("hospital-visit-discharge-date"))
        ).toBe("Discharge Date: Not available");
        for (const id of [
            "hospital-visit-location",
            "hospital-visit-provider",
            "hospital-visit-date",
        ]) {
            expect(screen.getByTestId(`${id}-info-button`)).toBeTruthy();
        }
    });

    it("an inpatient visit has no date tip", async () => {
        await render(
            <HospitalVisitEntry
                entry={
                    new HospitalVisitTimelineEntry(
                        visit({ visitType: "Inpatient" })
                    )
                }
                hdid="HDID1"
            />
        );
        await press(screen.getByLabelText(/VGH/));
        expect(
            screen.queryByTestId("hospital-visit-date-info-button")
        ).toBeNull();
    });
});
