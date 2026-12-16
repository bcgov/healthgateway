import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import { StyleSheet, View } from "react-native";

import { NoteTimelineEntry } from "@/models/timeline/noteTimelineEntry";
import { useTimelineStore } from "@/stores/timeline.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, updateStores } from "@/test/fixtures";
import { press, render, screen } from "@/test/ui";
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

    const renderCard = () =>
        render(
            <TimelineEntryCard
                entry={entry}
                title="Flu shot"
                testID="card"
                headerMenu={<View testID="menu" accessibilityRole="button" />}
            >
                <View testID="details" />
            </TimelineEntryCard>
        );

    // the icon font is mocked as text, and the fixed-width box around it is a real view (web's is covered in
    // IconFixedWidth.test.tsx)
    it("draws the entry icon like the web client's x-large v-icon: 30px tall in Font Awesome's 1.25em box", async () => {
        await renderCard();
        let node = screen.getByText(/^icon:/).parent;
        while (node && !node.props.style) {
            node = node.parent;
        }
        expect(StyleSheet.flatten(node?.props.style as never)).toMatchObject({
            width: 37.5,
            height: 30,
        });
    });

    describe("at the open iPhone Duo's 669 by 951", () => {
        beforeEach(() => setBreakpoint(669, 951));

        const pressHeader = async () =>
            press(screen.getByLabelText(/^2026-Oct-01/));

        it("expands in place and collapses again", async () => {
            await renderCard();
            await pressHeader();
            expect(screen.getByTestId("details")).toBeTruthy();
            expect(useTimelineStore.getState().fullscreenEntry).toBeUndefined();
            await pressHeader();
            expect(screen.queryByTestId("details")).toBeNull();
        });

        it("collapses when the Duo folds, and stays collapsed when it opens", async () => {
            await render(
                <TimelineEntryCard entry={entry} title="Flu shot">
                    <View testID="details" />
                </TimelineEntryCard>
            );
            await pressHeader();
            expect(screen.getByTestId("details")).toBeTruthy();

            updateStores(() => setBreakpoint(466, 678));
            expect(screen.queryByTestId("details")).toBeNull();

            updateStores(() => setBreakpoint(669, 951));
            expect(screen.queryByTestId("details")).toBeNull();
        });
    });

    it("opens full screen on a phone in landscape", async () => {
        setBreakpoint(874, 402);
        await renderCard();
        await press(screen.getByLabelText(/^2026-Oct-01/));
        expect(useTimelineStore.getState().fullscreenEntry).toBe(entry);
        expect(screen.queryByTestId("details")).toBeNull();
    });
});
