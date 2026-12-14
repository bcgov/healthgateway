import { afterEach, describe, expect, it } from "@jest/globals";

import { AppText } from "@/components/common/AppText";
import { Dialog } from "@/components/common/Dialog";
import { useAppLockStore } from "@/stores/appLock.store";
import { useEnvironmentStore } from "@/stores/environment.store";
import { updateStores } from "@/test/fixtures";
import { render, screen, textOf } from "@/test/ui";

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

    describe("the environment banner, which a full-screen dialog covers in the shell", () => {
        afterEach(() => {
            updateStores(() =>
                useEnvironmentStore.setState({
                    selected: undefined,
                    effective: "local",
                })
            );
        });

        it("is shown at the top of a full-screen dialog", async () => {
            useEnvironmentStore.setState({ selected: "dev", effective: "dev" });
            await render(
                <Dialog visible fullscreen title="Full">
                    <AppText>content</AppText>
                </Dialog>
            );
            expect(textOf(screen.getByTestId("environmentBanner"))).toBe(
                "Development"
            );
        });

        it("is left to the shell under a centred dialog", async () => {
            useEnvironmentStore.setState({ selected: "dev", effective: "dev" });
            await render(
                <Dialog visible title="Centred">
                    <AppText>content</AppText>
                </Dialog>
            );
            expect(screen.queryByTestId("environmentBanner")).toBeNull();
        });
    });
});
