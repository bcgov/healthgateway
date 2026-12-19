import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { Action, Origin, Type } from "@/constants/tracking";
import { SpecialAuthorityRequestTimelineEntry } from "@/models/timeline/specialAuthorityRequestTimelineEntry";
import { TimelineFilterBuilder } from "@/models/timeline/timelineFilter";
import { services } from "@/services/container";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn } from "@/test/fixtures";
import { press, render, screen, textOf } from "@/test/ui";
import { SpecialAuthorityRequestEntry } from "@/views/private/timeline/entries/SpecialAuthorityRequestEntry";

jest.mock("@/utils/openExternal", () => ({
    openExternal: jest.fn(async () => undefined),
}));

const model = {
    drugName: "OZEMPIC",
    requestStatus: "Approved",
    requestedDate: "2024-01-10",
    prescriberFirstName: "Ada",
    prescriberLastName: "Lovelace",
    effectiveDate: "2024-01-15",
    referenceNumber: "SA-1",
};

async function renderExpanded() {
    await render(
        <SpecialAuthorityRequestEntry
            entry={new SpecialAuthorityRequestTimelineEntry(model)}
            hdid="HDID1"
        />
    );
    await press(screen.getByLabelText(/OZEMPIC/));
}

describe("SpecialAuthorityRequestEntry (SpecialAuthorityRequestTimelineComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
        jest.spyOn(services.tracking, "trackEvent").mockImplementation(
            () => undefined
        );
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("drug name and status in the header; prescriber, reference and dates (yyyy-MM-dd, Not available when missing) in the details", async () => {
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
        expect(screen.getByText("Not available")).toBeTruthy();
    });

    it("shows the coverage note and the Learn more links", async () => {
        await renderExpanded();
        expect(
            textOf(screen.getByTestId("special-authority-coverage-note"))
        ).toBe(
            "Special Authority coverage starts on the effective date. It is not retroactive."
        );
        expect(screen.getByText("Learn more:")).toBeTruthy();
        const list = textOf(screen.getByTestId("special-authority-learn-more"));
        expect(list).toContain("What is covered by Special Authority");
        expect(list).toContain("What help does BC PharmaCare provide");
        expect(list).toContain(
            "Register for Fair PharmaCare to get help with prescription costs"
        );
        expect(textOf(screen.getByTestId("special-authority-link"))).toBe(
            "Special Authority"
        );
        expect(textOf(screen.getByTestId("bc-pharmacare-link"))).toBe(
            "BC PharmaCare"
        );
        expect(textOf(screen.getByTestId("fair-pharmacare-link"))).toBe(
            "Fair PharmaCare"
        );
    });

    it.each([
        {
            testID: "special-authority-link",
            label: "Special Authority help",
            url: "https://www2.gov.bc.ca/gov/content?id=832D3C99E7A44B57A54A620F5AF5DDAA",
        },
        {
            testID: "bc-pharmacare-link",
            label: "BC PharmaCare help",
            url: "https://www2.gov.bc.ca/gov/content?id=D1A5394E2B5F4A358A65C07D202E8955",
        },
        {
            testID: "fair-pharmacare-link",
            label: "Fair PharmaCare guide",
            url: "https://www2.gov.bc.ca/gov/content?id=0D98851716694237AC5B7270EEE6EA54",
        },
    ])(
        "tracks an external_link event for $testID",
        async ({ testID, label, url }) => {
            await renderExpanded();
            await press(screen.getByTestId(testID));
            expect(services.tracking.trackEvent).toHaveBeenCalledWith({
                action: Action.ExternalLink,
                text: label,
                origin: Origin.Timeline,
                destination: label,
                type: Type.SpecialAuthority,
                url,
            });
        }
    );
});
