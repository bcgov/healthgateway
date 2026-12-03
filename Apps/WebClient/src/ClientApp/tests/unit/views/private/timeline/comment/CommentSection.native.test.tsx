import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { useFocusedInputHandler } from "react-native-keyboard-controller";

import { CommentEntryType } from "@/constants/commentEntryType";
import { SpecialAuthorityRequestTimelineEntry } from "@/models/timeline/specialAuthorityRequestTimelineEntry";
import type { UserComment } from "@/models/userComment";
import { useCommentStore } from "@/stores/comment.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn, updateStores } from "@/test/fixtures";
import { fireLayout, focus, inAct, press, render, screen } from "@/test/ui";
import { SpecialAuthorityRequestEntry } from "@/views/private/timeline/entries/SpecialAuthorityRequestEntry";
import { EntryDetailsLayout } from "@/views/private/timeline/EntryDetailsLayout";

const existing: UserComment = {
    id: "c1",
    userProfileId: "HDID1",
    parentEntryId: "SA-1",
    text: "Called the pharmacy",
    createdDateTime: "2024-01-12T10:00:00",
    version: 1,
    entryTypeCode: CommentEntryType.SpecialAuthorityRequest,
};
const request = {
    drugName: "OZEMPIC",
    requestStatus: "Approved",
    requestedDate: "2024-01-10",
    referenceNumber: "SA-1",
};

function Card() {
    return (
        <SpecialAuthorityRequestEntry
            entry={new SpecialAuthorityRequestTimelineEntry(request)}
            hdid="HDID1"
            commentsAreEnabled
            isMobileDetails
        />
    );
}

// web leaves keeping the field in sight to the browser rather than the keyboard library
describe("comments on a timeline entry (CommentSection / Comment / AddComment ports)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
        updateStores(() =>
            useCommentStore.setState({ comments: { "SA-1": [existing] } })
        );
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    it("full screen: while an edited comment's field has focus, all of the comment's box under the field is kept above the keyboard", async () => {
        setBreakpoint(390);
        await render(
            <EntryDetailsLayout testID="entryDetailsScroll">
                <Card />
            </EntryDetailsLayout>
        );
        const bottomOffset = () =>
            screen.getByTestId("entryDetailsScroll").props
                .bottomOffset as number;
        await press(screen.getByTestId("showCommentsBtn"));
        await press(screen.getByTestId("commentMenuBtn"));
        await press(screen.getByTestId("commentMenuEditBtn"));
        expect(
            String(screen.getByTestId("editCommentFieldArea").props.className)
        ).not.toMatch(/\bflex-1\b/);
        // Caret not yet known: all of the box under the field's top is kept
        await fireLayout(screen.getByTestId("commentBox"), { height: 120 });
        const withoutButtons = bottomOffset();
        await focus(screen.getByTestId("editCommentInput"));
        expect(bottomOffset()).toBe(withoutButtons + 120);
        await press(screen.getByText("Cancel"));
        expect(bottomOffset()).toBe(withoutButtons);
    });

    it("full screen: the edited field's caret, reported as it gains focus and before its onFocus, reduces the space kept under it", async () => {
        setBreakpoint(390);
        await render(
            <EntryDetailsLayout testID="entryDetailsScroll">
                <Card />
            </EntryDetailsLayout>
        );
        const bottomOffset = () =>
            screen.getByTestId("entryDetailsScroll").props
                .bottomOffset as number;
        await press(screen.getByTestId("showCommentsBtn"));
        await press(screen.getByTestId("commentMenuBtn"));
        await press(screen.getByTestId("commentMenuEditBtn"));
        await fireLayout(screen.getByTestId("commentBox"), { height: 120 });
        const withoutButtons = bottomOffset();
        const caret = { x: 0, y: 48, position: 0 };
        await inAct(() =>
            jest
                .mocked(useFocusedInputHandler)
                .mock.calls.at(-1)?.[0]
                .onSelectionChange?.({
                    target: 1,
                    selection: { start: caret, end: caret },
                })
        );
        await focus(screen.getByTestId("editCommentInput"));
        expect(bottomOffset()).toBe(withoutButtons + 120 - 48);
    });
});
