import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { NoteTimelineEntry } from "@/models/timeline/noteTimelineEntry";
import { services } from "@/services/container";
import { useTimelineStore } from "@/stores/timeline.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter, routerState } from "@/test/expoRouterMock";
import {
    configFixture,
    fakeAuth,
    resetStores,
    signInRegistered,
    updateStores,
} from "@/test/fixtures";
import { press, render, screen } from "@/test/ui";
import { TimelineEntryView } from "@/views/private/timeline/entries";
import { FullscreenTimelineEntry } from "@/views/private/timeline/FullscreenTimelineEntry";

const note = (id: string, title: string, journalDate: string) =>
    new NoteTimelineEntry({
        id,
        hdId: "HDID1",
        title,
        // long enough to have details: the header shows only a summary of it
        text: `${title} ${"long text ".repeat(30)}`.trim(),
        journalDate,
        version: 1,
    });
const body = (title: string) => `${title} ${"long text ".repeat(30)}`.trim();
const first = note("n1", "First", "2026-10-01");
const second = note("n2", "Second", "2026-09-01");

const fullscreen = () => useTimelineStore.getState().fullscreenEntry;

describe("an open timeline entry across a fold", () => {
    const Timeline = () => (
        <>
            <TimelineEntryView entry={first} hdid="HDID1" />
            <TimelineEntryView entry={second} hdid="HDID1" />
            <FullscreenTimelineEntry hdid="HDID1" />
        </>
    );
    const resize = (width: number, height: number) =>
        updateStores(() => setBreakpoint(width, height));
    const pressCard = (date: RegExp) => press(screen.getByLabelText(date));
    const firstCard = /^2026-Oct-01/;

    beforeEach(() => {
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

    it("narrowing closes the entry, as the web client does", async () => {
        setBreakpoint(1366, 768);
        await render(<Timeline />);
        await pressCard(firstCard);
        expect(screen.getByText(body("First"))).toBeTruthy();
        resize(800, 768);
        expect(fullscreen()).toBeUndefined();
        expect(screen.queryByText(body("First"))).toBeNull();
    });
});
