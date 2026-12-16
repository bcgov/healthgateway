import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { SpecialAuthorityRequestTimelineEntry } from "@/models/timeline/specialAuthorityRequestTimelineEntry";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn } from "@/test/fixtures";
import { attrOf, press, render, screen } from "@/test/ui";
import { SpecialAuthorityRequestEntry } from "@/views/private/timeline/entries/SpecialAuthorityRequestEntry";

describe("SpecialAuthorityRequestEntry (web)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
    });

    it.each([
        {
            testID: "special-authority-link",
            url: "https://www2.gov.bc.ca/gov/content?id=832D3C99E7A44B57A54A620F5AF5DDAA",
        },
        {
            testID: "bc-pharmacare-link",
            url: "https://www2.gov.bc.ca/gov/content?id=D1A5394E2B5F4A358A65C07D202E8955",
        },
        {
            testID: "fair-pharmacare-link",
            url: "https://www2.gov.bc.ca/gov/content?id=0D98851716694237AC5B7270EEE6EA54",
        },
    ])("$testID opens its page in a new tab", async ({ testID, url }) => {
        await render(
            <SpecialAuthorityRequestEntry
                entry={
                    new SpecialAuthorityRequestTimelineEntry({
                        drugName: "OZEMPIC",
                        requestStatus: "Approved",
                        requestedDate: "2024-01-10",
                        referenceNumber: "SA-1",
                    })
                }
                hdid="HDID1"
            />
        );
        await press(screen.getByLabelText(/OZEMPIC/));
        const link = screen.getByTestId(testID);
        expect(attrOf(link, "href")).toBe(url);
        expect(attrOf(link, "target")).toBe("_blank");
    });
});
