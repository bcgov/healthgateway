import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { NoteTimelineEntry } from "@/models/timeline/noteTimelineEntry";
import { services } from "@/services/container";
import { useTimelineStore } from "@/stores/timeline.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter, router, routerState } from "@/test/expoRouterMock";
import {
    configFixture,
    fakeAuth,
    resetStores,
    signInRegistered,
    updateStores,
} from "@/test/fixtures";
import { render, screen, waitFor } from "@/test/ui";
import { FullscreenTimelineEntry } from "@/views/private/timeline/FullscreenTimelineEntry";

const entry = new NoteTimelineEntry({
    id: "n1",
    hdId: "HDID1",
    title: "Flu shot",
    text: "Left arm",
    journalDate: "2026-10-01",
    version: 1,
});

const openEntry = () =>
    updateStores(() => useTimelineStore.getState().openFullscreenEntry(entry));

describe("FullscreenTimelineEntry", () => {
    beforeEach(() => {
        setBreakpoint(390);
        resetRouter("/timeline");
        routerState.focused = true;
        services.initialize(configFixture, fakeAuth());
        signInRegistered();
    });
    afterEach(() => {
        updateStores(() => useTimelineStore.getState().closeFullscreenEntry());
        routerState.focused = true;
        resetStores();
    });

    it("opens the web client's full-screen dialog, with its back button", async () => {
        await render(<FullscreenTimelineEntry hdid="HDID1" />);
        openEntry();
        await waitFor(() =>
            expect(screen.getByTestId("entryDetailsCard")).toBeTruthy()
        );
        expect(screen.getByTestId("backBtn")).toBeTruthy();
        expect(router.push).not.toHaveBeenCalled();
    });
});
