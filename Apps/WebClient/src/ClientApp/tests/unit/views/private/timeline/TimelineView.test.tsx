import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { services } from "@/services/container";
import { useConfigStore } from "@/stores/config.store";
import { useNoteDialogStore } from "@/stores/note.store";
import { setBreakpoint } from "@/test/breakpointMock";
import {
    configFixture,
    requestResult,
    resetStores,
    startSignedIn,
    updateStores,
} from "@/test/fixtures";
import { isWithin, press, render, screen, textOf, unmount } from "@/test/ui";
import { TimelineView } from "@/views/private/timeline/TimelineView";

describe("TimelineView (UserTimelineView.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
        updateStores(() =>
            useConfigStore.setState({
                config: {
                    ...configFixture,
                    webClient: {
                        ...configFixture.webClient,
                        featureToggleConfiguration: {
                            ...configFixture.webClient
                                .featureToggleConfiguration,
                            datasets: [{ name: "Note", enabled: true }],
                        },
                    },
                },
            })
        );
        jest.spyOn(services.userNote, "getNotes").mockResolvedValue(
            requestResult([])
        );
    });
    afterEach(async () => {
        await unmount();
        resetStores();
        updateStores(() => useNoteDialogStore.getState().closeDialog());
        jest.restoreAllMocks();
    });

    it("puts Add a Note beside the Filter button, not in the page title, and it opens the note dialog", async () => {
        await render(<TimelineView />);
        const button = screen.getByTestId("addNoteBtn");
        expect(
            screen.queryByTestId("timeline-page-title") === null ||
                !isWithin(button, screen.getByTestId("timeline-page-title"))
        ).toBe(true);
        await press(button);
        expect(useNoteDialogStore.getState().open).toBe(true);
    });

    it("shows Add a Note's label on a narrow window", async () => {
        setBreakpoint(400);
        await render(<TimelineView />);
        expect(textOf(screen.getByTestId("addNoteBtn"))).toBe("Add a Note");
    });
});
