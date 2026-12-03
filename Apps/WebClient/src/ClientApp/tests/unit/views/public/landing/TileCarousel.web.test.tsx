import { describe, expect, it } from "@jest/globals";

import { getAccessLinks } from "@/constants/accessLinks";
import { expectNoAxeViolations } from "@/test/axe";
import { attrOf, render, screen } from "@/test/ui";
import { TileCarousel } from "@/views/public/landing/TileCarousel";

describe("TileCarousel", () => {
    const tiles = getAccessLinks();

    it("marks the slide on screen with aria-current, which a button allows (aria-selected it does not)", async () => {
        await render(
            <TileCarousel
                tiles={tiles}
                cardTestID="access-card"
                mobileCardTestID="mobile-access-card"
                columns={4}
                carousel
            />
        );
        const dots = screen.getAllByTestId(
            /mobile-access-card-carousel-delimiter-/
        );
        expect(dots.map((d) => attrOf(d, "aria-current"))).toEqual([
            "true",
            ...tiles.slice(1).map(() => undefined),
        ]);
        expect(dots.some((d) => attrOf(d, "aria-selected") !== undefined)).toBe(
            false
        );
        await expectNoAxeViolations(document.body);
    });
});
