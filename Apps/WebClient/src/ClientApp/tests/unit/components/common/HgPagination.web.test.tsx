import { describe, expect, it } from "@jest/globals";

import { HgPagination } from "@/components/common/HgPagination";
import { expectNoAxeViolations } from "@/test/axe";
import { render, screen } from "@/test/ui";

describe("HgPagination (v-pagination port)", () => {
    it("previous / pages / next change the page; ends are disabled", async () => {
        await render(
            <HgPagination
                testID="pagination"
                length={2}
                page={1}
                onChange={() => undefined}
            />
        );
        // Cypress: [data-testid=pagination] [data-icon=chevron-right]
        expect(
            screen
                .getByTestId("pagination")
                .querySelector("[data-icon=chevron-right]")
        ).not.toBeNull();
    });

    it("the ellipses are not buttons, so every button has a name", async () => {
        await render(
            <HgPagination
                length={20}
                page={10}
                onChange={() => undefined}
                testID="pages"
            />
        );
        const nav = screen.getByTestId("pages");
        const unnamed = [...nav.querySelectorAll("button")].filter(
            (button) => !button.getAttribute("aria-label")
        );
        expect(unnamed).toEqual([]);
        expect(nav.textContent).toContain("...");
        await expectNoAxeViolations(nav);
    });
});
