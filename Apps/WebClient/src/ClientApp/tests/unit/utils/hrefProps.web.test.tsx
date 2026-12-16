import { describe, expect, it } from "@jest/globals";

import { hrefProps } from "@/utils/hrefProps";

describe("hrefProps", () => {
    it("the anchor props, with a new-tab target on request", () => {
        expect(hrefProps("/terms")).toEqual({
            href: "/terms",
            hrefAttrs: undefined,
        });
        expect(hrefProps("https://example.test", { newTab: true })).toEqual({
            href: "https://example.test",
            hrefAttrs: { target: "_blank", rel: "noopener noreferrer" },
        });
    });
});
