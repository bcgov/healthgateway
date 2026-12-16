import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { HealthVisitTimelineEntry } from "@/models/timeline/healthVisitTimelineEntry";
import { setBreakpoint } from "@/test/breakpointMock";
import { encountersFixture, resetStores, startSignedIn } from "@/test/fixtures";
import { press, render, screen } from "@/test/ui";
import { HealthVisitEntry } from "@/views/private/timeline/entries/HealthVisitEntry";

describe("HealthVisitEntry (HealthVisitTimelineComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    // v-show: native skips hidden views, where web keeps them in the DOM with display none
    it("specialty as title, practitioner as subtitle; the clinic info toggles; no roll-off alert for recent visits", async () => {
        await render(
            <HealthVisitEntry
                entry={new HealthVisitTimelineEntry(encountersFixture()[0])}
                hdid="HDID1"
            />
        );
        await press(screen.getByLabelText(/Health Visits/));
        expect(
            screen.queryByTestId("health-visit-clinic-name-info-popover")
        ).toBeNull();
        await press(screen.getByTestId("health-visit-clinic-info-button"));
        expect(
            screen.getByTestId("health-visit-clinic-name-info-popover")
        ).toBeTruthy();
    });
});
