import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { Settings } from "luxon";

import { HealthVisitTimelineEntry } from "@/models/timeline/healthVisitTimelineEntry";
import { TimelineFilterBuilder } from "@/models/timeline/timelineFilter";
import { setBreakpoint } from "@/test/breakpointMock";
import { encountersFixture, resetStores, startSignedIn } from "@/test/fixtures";
import { press, render, screen, textOf } from "@/test/ui";
import { HealthVisitEntry } from "@/views/private/timeline/entries/HealthVisitEntry";

// the roll-off warning depends on today: the fixture's "recent" visit turns six years old in 2031
const realNow = Settings.now;
beforeAll(() => {
    Settings.now = () => new Date("2026-10-31T12:00:00Z").getTime();
});
afterAll(() => {
    Settings.now = realNow;
});

describe("HealthVisitTimelineEntry (healthVisitTimelineEntry.ts port)", () => {
    it("unknown practitioner fallback, roll-off warning for visits six or more years old, keyword search", () => {
        const [recent, old] = encountersFixture().map(
            (e) => new HealthVisitTimelineEntry(e)
        );
        expect(recent.showRollOffWarning).toBe(false);
        expect(old.showRollOffWarning).toBe(true);
        expect(old.practitionerName).toBe("Unknown Practitioner");
        expect(
            recent.matchesFilter(
                TimelineFilterBuilder.create().withKeyword("downtown").build()
            )
        ).toBe(true);
    });
});

describe("HealthVisitEntry (HealthVisitTimelineComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("specialty as title, practitioner as subtitle; the clinic info toggles; no roll-off alert for recent visits", async () => {
        await render(
            <HealthVisitEntry
                entry={new HealthVisitTimelineEntry(encountersFixture()[0])}
                hdid="HDID1"
            />
        );
        expect(textOf(screen.getByTestId("entryCardDetailsTitle"))).toBe(
            "General Practice"
        );
        expect(textOf(screen.getByTestId("entryCardDetailsSubtitle"))).toBe(
            "Dr Who"
        );
        await press(screen.getByLabelText(/Health Visits/));
        expect(textOf(screen.getByTestId("encounterClinicName"))).toBe(
            "Clinic/Practitioner: Downtown Clinic"
        );
        await press(screen.getByTestId("health-visit-clinic-info-button"));
        expect(
            screen.getByTestId("health-visit-clinic-name-info-popover")
        ).toBeTruthy();
        expect(screen.queryByTestId("encounterRolloffAlert")).toBeNull();
    });

    it("an old visit shows the roll-off warning", async () => {
        await render(
            <HealthVisitEntry
                entry={new HealthVisitTimelineEntry(encountersFixture()[1])}
                hdid="HDID1"
            />
        );
        await press(screen.getByLabelText(/Health Visits/));
        expect(screen.getByTestId("encounterRolloffAlert")).toBeTruthy();
    });
});
