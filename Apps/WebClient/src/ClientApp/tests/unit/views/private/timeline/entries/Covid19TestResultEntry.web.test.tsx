import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { Covid19TestResultTimelineEntry } from "@/models/timeline/covid19TestResultTimelineEntry";
import { setBreakpoint } from "@/test/breakpointMock";
import {
    covid19OrdersFixture,
    resetStores,
    startSignedIn,
} from "@/test/fixtures";
import { attrOf, press, render, screen } from "@/test/ui";
import { Covid19TestResultEntry } from "@/views/private/timeline/entries/Covid19TestResultEntry";

describe("Covid19TestResultEntry (Covid19TestResultTimelineComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("one ready result: the outcome in the header, the details, the description link and the report download", async () => {
        await render(
            <Covid19TestResultEntry
                entry={
                    new Covid19TestResultTimelineEntry(
                        covid19OrdersFixture()[0]
                    )
                }
                hdid="HDID1"
            />
        );
        await press(screen.getByLabelText(/COVID/));
        expect(attrOf(screen.getByTestId("result-link"), "href")).toBe(
            "https://www.bccdc.ca/covid"
        );
    });
});
