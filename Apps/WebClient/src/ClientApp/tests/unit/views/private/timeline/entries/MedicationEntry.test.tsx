import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { MedicationTimelineEntry } from "@/models/timeline/medicationTimelineEntry";
import { setBreakpoint } from "@/test/breakpointMock";
import {
    medicationStatementsFixture,
    resetStores,
    startSignedIn,
} from "@/test/fixtures";
import { press, render, screen, textOf } from "@/test/ui";
import { MedicationEntry } from "@/views/private/timeline/entries/MedicationEntry";

describe("MedicationEntry (MedicationTimelineComponent.vue port)", () => {
    const [rx, assessment] = medicationStatementsFixture();
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("a prescription: header, then practitioner, DIN, quantity, form, manufacturer, ingredients, pharmacy and directions", async () => {
        await render(
            <MedicationEntry
                entry={new MedicationTimelineEntry(rx)}
                hdid="HDID1"
            />
        );
        expect(textOf(screen.getByTestId("medicationTitle"))).toContain(
            "Medications"
        );
        expect(textOf(screen.getByTestId("entryCardDetailsTitle"))).toBe(
            "Amoxicillin"
        );
        expect(textOf(screen.getByTestId("entryCardDetailsSubtitle"))).toBe(
            "500 mg capsule"
        );
        await press(screen.getByLabelText(/Medications/));
        expect(textOf(screen.getByTestId("medication-practitioner"))).toBe(
            "Practitioner: SMITH"
        );
        expect(textOf(screen.getByTestId("medication-din-pin"))).toBe(
            "DIN: 2240684"
        );
        expect(textOf(screen.getByTestId("medication-quantity"))).toBe(
            "Quantity: 30"
        );
        expect(textOf(screen.getByTestId("medication-ingredient-0"))).toBe(
            "AMOXICILLIN"
        );
        expect(textOf(screen.getByTestId("medication-strength-0"))).toBe(
            "500MG"
        );
        expect(textOf(screen.getByTestId("medication-pharmacy-name"))).toBe(
            "Filled at: Main St Pharmacy"
        );
        expect(textOf(screen.getByTestId("medication-pharmacy-phone"))).toBe(
            "Phone Number: (250) 555-1234"
        );
        expect(textOf(screen.getByTestId("medication-pharmacy-fax"))).toBe(
            "Fax: (250) 555-9876"
        );
        expect(textOf(screen.getByTestId("medication-directions"))).toBe(
            "Directions for use: Take one daily"
        );
        expect(screen.queryByTestId("pharmacist-outcome")).toBeNull();
    });

    it("a pharmacist assessment: PIN, pharmacy, outcome and the redirect note", async () => {
        await render(
            <MedicationEntry
                entry={new MedicationTimelineEntry(assessment)}
                hdid="HDID1"
            />
        );
        await press(screen.getByLabelText(/Medications/));
        expect(textOf(screen.getByTestId("medication-din-pin"))).toBe(
            "PIN: 66128150"
        );
        expect(textOf(screen.getByTestId("medication-pharmacy-name"))).toBe(
            "Pharmacy: Corner Pharmacy"
        );
        expect(textOf(screen.getByTestId("pharmacist-outcome"))).toBe(
            "Outcome: Prescription provided"
        );
        expect(
            screen.getByTestId("pharmacist-redirected-to-provider")
        ).toBeTruthy();
        expect(screen.queryByTestId("medication-directions")).toBeNull();
        expect(screen.queryByTestId("medication-pharmacy-phone")).toBeNull();
    });
});
