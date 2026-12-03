import { afterEach, describe, expect, it } from "@jest/globals";

import { AppText } from "@/components/common/AppText";
import { Dialog } from "@/components/common/Dialog";
import { useAppLockStore } from "@/stores/appLock.store";
import { updateStores } from "@/test/fixtures";
import { render, screen } from "@/test/ui";

describe("Dialog (v-dialog port)", () => {
    describe("inline (drawn over the screen, not in a modal window)", () => {
        afterEach(() => {
            updateStores(() => useAppLockStore.setState({ locked: false }));
        });

        it("not hidden by the lock, unlike a modal window (the lock screen is drawn above it)", async () => {
            useAppLockStore.setState({ locked: true });
            await render(
                <>
                    <Dialog visible inline title="Inline">
                        <AppText>inline</AppText>
                    </Dialog>
                    <Dialog visible title="Window">
                        <AppText>window</AppText>
                    </Dialog>
                </>
            );
            expect(screen.getByText("inline")).toBeTruthy();
            expect(screen.queryByText("window")).toBeNull();
        });
    });
});
