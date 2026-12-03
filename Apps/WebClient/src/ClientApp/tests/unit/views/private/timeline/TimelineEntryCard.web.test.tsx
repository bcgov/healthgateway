import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { View } from "react-native";

import { NoteTimelineEntry } from "@/models/timeline/noteTimelineEntry";
import { useTimelineStore } from "@/stores/timeline.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, updateStores } from "@/test/fixtures";
import { inAct, press, render, screen } from "@/test/ui";
import { TimelineEntryCard } from "@/views/private/timeline/TimelineEntryCard";

const entry = new NoteTimelineEntry({
    id: "n1",
    hdId: "HDID1",
    title: "Flu shot",
    text: "Left arm",
    journalDate: "2026-10-01",
    version: 1,
});

describe("TimelineEntryCard", () => {
    beforeEach(() => setBreakpoint(1366));
    afterEach(() => {
        updateStores(() => useTimelineStore.getState().closeFullscreenEntry());
        resetStores();
    });

    const renderCard = (isMobileDetails = false) =>
        render(
            <TimelineEntryCard
                entry={entry}
                title="Flu shot"
                testID="card"
                isMobileDetails={isMobileDetails}
                headerMenu={<View testID="menu" accessibilityRole="button" />}
            >
                <View testID="details" />
            </TimelineEntryCard>
        );

    it("has one child, for `.children().within()`", async () => {
        await renderCard(true);
        const card = screen.getByTestId("card");
        expect(card.children).toHaveLength(1);
    });

    describe("at the open iPhone Duo's 669 by 951", () => {
        beforeEach(() => setBreakpoint(669, 951));

        it("opens full screen, as the web client does under 960", async () => {
            await renderCard();
            await press(screen.getByLabelText(/^2026-Oct-01/));
            expect(useTimelineStore.getState().fullscreenEntry).toBe(entry);
            expect(screen.queryByTestId("details")).toBeNull();
        });
    });

    const click = (id: string) => inAct(() => screen.getByTestId(id).click());

    it("a click sent straight to the title opens and closes the details", async () => {
        await renderCard();
        expect(screen.queryByTestId("details")).toBeNull();
        await click("entryCardDetailsTitle");
        expect(screen.getByTestId("details")).toBeTruthy();
        await click("entryCardDetailsTitle");
        expect(screen.queryByTestId("details")).toBeNull();
    });

    it("a click on a button in the header leaves the details alone", async () => {
        await renderCard();
        await click("menu");
        expect(screen.queryByTestId("details")).toBeNull();
    });
});
