import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { resetStores, signInRegistered } from "@/test/fixtures";
import { isChecked, pressKey, render, screen } from "@/test/ui";
import { AddQuickLinkDialog } from "@/views/private/home/AddQuickLinkDialog";

describe("AddQuickLinkDialog (AddQuickLinkComponent.vue port)", () => {
    beforeEach(() => signInRegistered());
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("Space toggles a chip, as on a checkbox", async () => {
        await render(<AddQuickLinkDialog visible onClose={() => undefined} />);
        await pressKey(screen.getByTestId("Immunization-filter"), " ");
        expect(isChecked(screen.getByTestId("Immunization-filter"))).toBe(true);
        await pressKey(screen.getByTestId("Immunization-filter"), " ");
        expect(isChecked(screen.getByTestId("Immunization-filter"))).toBe(
            false
        );
    });
});
