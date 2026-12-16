import { describe, expect, it, jest } from "@jest/globals";

import { AppText } from "@/components/common/AppText";
import { Dialog } from "@/components/common/Dialog";
import { HgButton } from "@/components/common/HgButton";
import { render, screen } from "@/test/ui";

describe("Dialog (v-dialog port)", () => {
    describe("inline (drawn over the screen, not in a modal window)", () => {
        it("shows its title, content and actions", async () => {
            await render(
                <Dialog
                    visible
                    inline
                    title="Update required"
                    actions={<HgButton text="Update" onPress={jest.fn()} />}
                >
                    <AppText>Install it</AppText>
                </Dialog>
            );
            expect(screen.getByText("Update required")).toBeTruthy();
            expect(screen.getByText("Install it")).toBeTruthy();
            expect(screen.getByText("Update")).toBeTruthy();
        });

        it("renders nothing while not visible", async () => {
            await render(
                <Dialog visible={false} inline title="Update required">
                    <AppText>Install it</AppText>
                </Dialog>
            );
            expect(screen.queryByText("Update required")).toBeNull();
        });
    });
});
