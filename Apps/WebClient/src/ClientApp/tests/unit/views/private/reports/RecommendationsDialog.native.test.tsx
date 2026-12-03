import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { services } from "@/services/container";
import { setBreakpoint } from "@/test/breakpointMock";
import {
    configFixture,
    fakeAuth,
    immunizationResultFixture,
    resetStores,
    signInRegistered,
} from "@/test/fixtures";
import { press, render, screen, waitFor } from "@/test/ui";
import { RecommendationsDialog } from "@/views/private/reports/RecommendationsDialog";

async function openDialog() {
    await render(
        <RecommendationsDialog visible hdid="HDID1" onClose={jest.fn()} />
    );
    await waitFor(() =>
        expect(screen.getAllByTestId("recommendationItem")).toHaveLength(2)
    );
}

describe("RecommendationsDialog (RecommendationsDialogComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        services.initialize(configFixture, fakeAuth());
        jest.spyOn(services.tracking, "trackEvent").mockImplementation(
            () => undefined
        );
        jest.spyOn(
            services.immunization,
            "getPatientImmunizations"
        ).mockResolvedValue(immunizationResultFixture);
        signInRegistered();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    it("Download Record goes straight to the prompt, with no format menu", async () => {
        await openDialog();
        await press(screen.getByTestId("export-recommendations-record-button"));
        expect(screen.queryByText("CSV")).toBeNull();
        expect(screen.getByText("Sensitive Document")).toBeTruthy();
    });
});
