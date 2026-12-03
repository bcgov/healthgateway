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
import { press, render, screen, unmount } from "@/test/ui";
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

    it("Health Records title (#subject) with Add a Note, which opens the note dialog", async () => {
        await render(<TimelineView />);
        expect(screen.getByTestId("addNoteBtn")).toBeTruthy();
        await press(screen.getByTestId("addNoteBtn"));
        expect(useNoteDialogStore.getState().open).toBe(true);
    });
});
