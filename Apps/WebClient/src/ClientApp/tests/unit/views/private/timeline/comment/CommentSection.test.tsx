import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { CommentEntryType } from "@/constants/commentEntryType";
import { SpecialAuthorityRequestTimelineEntry } from "@/models/timeline/specialAuthorityRequestTimelineEntry";
import type { UserComment } from "@/models/userComment";
import { services } from "@/services/container";
import { useCommentStore } from "@/stores/comment.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn, updateStores } from "@/test/fixtures";
import {
    changeText,
    isWithin,
    press,
    render,
    screen,
    textOf,
    waitFor,
} from "@/test/ui";
import { confirmAction } from "@/utils/confirm";
import { SpecialAuthorityRequestEntry } from "@/views/private/timeline/entries/SpecialAuthorityRequestEntry";
import { EntryDetailsLayout } from "@/views/private/timeline/EntryDetailsLayout";

jest.mock("@/utils/confirm", () => ({
    confirmAction: jest.fn(async () => true),
}));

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

function Card({ isMobileDetails = false }: { isMobileDetails?: boolean }) {
    return (
        <SpecialAuthorityRequestEntry
            entry={new SpecialAuthorityRequestTimelineEntry(request)}
            hdid="HDID1"
            commentsAreEnabled
            isMobileDetails={isMobileDetails}
        />
    );
}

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

    it("the header shows the comment icon; '1 Comment' toggles the list; posting adds a comment", async () => {
        jest.spyOn(services.userComment, "createComment").mockImplementation(
            async (_h, c) => ({
                ...c,
                id: "c2",
                createdDateTime: "2024-01-13T10:00:00",
            })
        );
        await render(<Card />);
        expect(screen.getByTestId("commentIcon")).toBeTruthy();
        expect(screen.queryByTestId("commentCount")).toBeNull();
        await press(screen.getByLabelText(/OZEMPIC/));
        expect(textOf(screen.getByTestId("showCommentsBtn"))).toBe("1 Comment");
        await press(screen.getByTestId("showCommentsBtn"));
        expect(textOf(screen.getByTestId("commentText"))).toBe(
            "Called the pharmacy"
        );
        await changeText(
            screen.getByTestId("add-comment-text-area"),
            "Approved for a year"
        );
        await press(screen.getByTestId("post-comment-btn"));
        await waitFor(() =>
            expect(screen.getAllByTestId("commentText")).toHaveLength(2)
        );
        expect(textOf(screen.getByTestId("commentCount"))).toBe("2");
        expect(services.userComment.createComment).toHaveBeenCalledWith(
            "HDID1",
            expect.objectContaining({
                text: "Approved for a year",
                parentEntryId: "SA-1",
                entryTypeCode: "SAR",
            })
        );
    });

    it("full screen: the field is pinned under the scrolling entry, and posting there opens the list", async () => {
        jest.spyOn(services.userComment, "createComment").mockImplementation(
            async (_h, c) => ({
                ...c,
                id: "c2",
                createdDateTime: "2024-01-13T10:00:00",
            })
        );
        setBreakpoint(390);
        await render(
            <EntryDetailsLayout testID="entryDetailsScroll">
                <Card isMobileDetails />
            </EntryDetailsLayout>
        );
        const field = screen.getByTestId("add-comment-text-area");
        expect(isWithin(field, screen.getByTestId("entryDetailsFooter"))).toBe(
            true
        );
        expect(isWithin(field, screen.getByTestId("entryDetailsScroll"))).toBe(
            false
        );
        await changeText(field, "Approved for a year");
        await press(screen.getByTestId("post-comment-btn"));
        await waitFor(() =>
            expect(screen.getAllByTestId("commentText")).toHaveLength(2)
        );
    });

    it("full screen: an entry held since it opened shows comments added, edited and deleted, with the count", async () => {
        jest.spyOn(services.userComment, "createComment").mockImplementation(
            async (_h, c) => ({
                ...c,
                id: "c2",
                createdDateTime: "2024-01-13T10:00:00",
            })
        );
        jest.spyOn(services.userComment, "updateComment").mockImplementation(
            async (_h, c) => c
        );
        jest.spyOn(services.userComment, "deleteComment").mockResolvedValue(
            undefined
        );
        setBreakpoint(390);
        const heldEntry = new SpecialAuthorityRequestTimelineEntry(request);
        await render(
            <EntryDetailsLayout>
                <SpecialAuthorityRequestEntry
                    entry={heldEntry}
                    hdid="HDID1"
                    commentsAreEnabled
                    isMobileDetails
                />
            </EntryDetailsLayout>
        );
        await changeText(
            screen.getByTestId("add-comment-text-area"),
            "Approved for a year"
        );
        await press(screen.getByTestId("post-comment-btn"));
        await waitFor(() =>
            expect(screen.getAllByTestId("commentText")).toHaveLength(2)
        );
        expect(textOf(screen.getByTestId("commentCount"))).toBe("2");

        await press(screen.getAllByTestId("commentMenuBtn")[0]);
        await press(screen.getByTestId("commentMenuEditBtn"));
        await changeText(screen.getByTestId("editCommentInput"), "Edited");
        await press(screen.getByTestId("saveCommentBtn"));
        await waitFor(() =>
            expect(textOf(screen.getAllByTestId("commentText")[0])).toBe(
                "Edited"
            )
        );

        await press(screen.getAllByTestId("commentMenuBtn")[0]);
        await press(screen.getByTestId("commentMenuDeleteBtn"));
        await waitFor(() =>
            expect(screen.getAllByTestId("commentText")).toHaveLength(1)
        );
        expect(textOf(screen.getByTestId("commentText"))).toBe(
            "Approved for a year"
        );
        expect(screen.queryByTestId("commentCount")).toBeNull();
    });

    it("Edit saves the new text; Delete asks first", async () => {
        jest.spyOn(services.userComment, "updateComment").mockImplementation(
            async (_h, c) => c
        );
        jest.spyOn(services.userComment, "deleteComment").mockResolvedValue(
            undefined
        );
        await render(<Card />);
        await press(screen.getByLabelText(/OZEMPIC/));
        await press(screen.getByTestId("showCommentsBtn"));
        await press(screen.getByTestId("commentMenuBtn"));
        await press(screen.getByTestId("commentMenuEditBtn"));
        await changeText(screen.getByTestId("editCommentInput"), "Edited");
        await press(screen.getByTestId("saveCommentBtn"));
        await waitFor(() =>
            expect(textOf(screen.getByTestId("commentText"))).toBe("Edited")
        );
        await press(screen.getByTestId("commentMenuBtn"));
        await press(screen.getByTestId("commentMenuDeleteBtn"));
        await waitFor(() =>
            expect(services.userComment.deleteComment).toHaveBeenCalled()
        );
        expect(confirmAction).toHaveBeenCalledWith(
            "Are you sure you want to delete this comment?"
        );
    });
});
