import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { resetStores, startSignedIn } from "@/test/fixtures";
import { press, render, screen } from "@/test/ui";
import { ManageAccountSection } from "@/views/private/profile/ManageAccountSection";

describe("ManageAccountSection", () => {
    beforeEach(() => {
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
    });

    it("the account removal warning is an alert, so it is read as soon as it appears", async () => {
        await render(<ManageAccountSection />);
        await press(screen.getByTestId("recoverAccountShowCloseWarningBtn"));
        const region = screen
            .getByText(/Your account will be marked for removal/)
            .closest('[role="alert"]');
        expect(region).not.toBeNull();
        expect(region?.getAttribute("aria-live")).toBe("assertive");
    });
});
