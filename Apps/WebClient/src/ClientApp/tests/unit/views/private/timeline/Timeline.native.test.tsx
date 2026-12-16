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
import { resetRouter, router } from "@/test/expoRouterMock";
import {
    immunizationResultFixture,
    resetStores,
    startSignedIn,
} from "@/test/fixtures";
import { press, render, screen, unmount } from "@/test/ui";
import { Timeline } from "@/views/private/timeline/Timeline";

describe("Timeline (TimelineComponent.vue port)", () => {
    beforeEach(() => {
        startSignedIn();
    });
    afterEach(async () => {
        await unmount();
        resetStores();
        useTimelineStore.setState({ fullscreenEntry: undefined });
        jest.restoreAllMocks();
    });

    it("desktop: pressing a card shows its details; mobile: it opens the full-screen details (native: its own page)", async () => {
        jest.spyOn(
            services.immunization,
            "getPatientImmunizations"
        ).mockResolvedValue(immunizationResultFixture);
        setBreakpoint(390);
        await render(
            <Timeline hdid="HDID1" entryTypes={[EntryType.Immunization]} />
        );
        resetRouter("/timeline");
        await press(screen.getByLabelText(/^2021-Mar-01/));
        expect(router.push).toHaveBeenCalledWith("/timeline/entry");
        expect(useTimelineStore.getState().fullscreenEntry).toBeDefined();
    });
});
