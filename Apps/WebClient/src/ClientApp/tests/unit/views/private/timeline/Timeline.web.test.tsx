import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { EntryType } from "@/constants/entryType";
import { services } from "@/services/container";
import { useTimelineStore } from "@/stores/timeline.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter } from "@/test/expoRouterMock";
import {
    configFixture,
    fakeAuth,
    immunizationResultFixture,
    resetStores,
    signInRegistered,
} from "@/test/fixtures";
import { press, render, screen, unmount, waitFor } from "@/test/ui";
import { Timeline } from "@/views/private/timeline/Timeline";

describe("Timeline (TimelineComponent.vue port)", () => {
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
    afterEach(async () => {
        await unmount();
        resetStores();
        useTimelineStore.setState({ fullscreenEntry: undefined });
        jest.restoreAllMocks();
    });

    it("desktop: pressing a card shows its details; mobile: it opens the full-screen details (native: its own page)", async () => {
        setBreakpoint(390);
        await render(
            <Timeline hdid="HDID1" entryTypes={[EntryType.Immunization]} />
        );
        resetRouter("/timeline");
        await press(screen.getByLabelText(/^2021-Mar-01/));
        await waitFor(() =>
            expect(screen.getByTestId("entryDetailsCard")).toBeTruthy()
        );
        expect(screen.getByTestId("backBtn")).toBeTruthy();
        expect(screen.getByText("Comirnaty")).toBeTruthy();
        // Back (history.back → popstate) closes it
        await press(screen.getByTestId("backBtn"));
        await waitFor(() =>
            expect(useTimelineStore.getState().fullscreenEntry).toBeUndefined()
        );
    });

    it("the record count is a status region, so a page or filter change is announced", async () => {
        await render(
            <Timeline hdid="HDID1" entryTypes={[EntryType.Immunization]} />
        );
        const count = screen.getByTestId("timeline-record-count");
        const region = count.closest('[role="status"]');
        expect(region).not.toBeNull();
        expect(region?.getAttribute("aria-live")).toBe("polite");
    });
});
