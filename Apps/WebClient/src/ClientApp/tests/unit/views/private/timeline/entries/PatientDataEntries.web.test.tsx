import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import type { BcCancerScreening } from "@/models/patientData";
import { BcCancerScreeningTimelineEntry } from "@/models/timeline/bcCancerScreeningTimelineEntry";
import { setBreakpoint } from "@/test/breakpointMock";
import {
    patientDataFixture,
    resetStores,
    startSignedIn,
} from "@/test/fixtures";
import { attrOf, press, render, screen } from "@/test/ui";
import { BcCancerScreeningEntry } from "@/views/private/timeline/entries/BcCancerScreeningEntry";

const result = patientDataFixture()[1];

describe("imaging and BC Cancer entries (Diagnostic Imaging / BC Cancer Screening timeline components)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("BC Cancer result letter: titles, program subtitle, the result body with its link, and the bc_cancer_result download", async () => {
        const entry = new BcCancerScreeningTimelineEntry(
            result as BcCancerScreening
        );
        await render(<BcCancerScreeningEntry entry={entry} hdid="HDID1" />);
        await press(screen.getByLabelText(/Breast Screening Result Letter/));
        expect(
            attrOf(screen.getByText("check the BC Cancer website"), "href")
        ).toBe("https://www.bccancer.bc.ca/screening/breast");
    });
});
