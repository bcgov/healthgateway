import { describe, expect, it } from "@jest/globals";

import { hrefProps } from "@/utils/hrefProps";

describe("hrefProps", () => {
    it("nothing, even with a destination", () => {
        expect(hrefProps("https://example.test")).toEqual({});
    });
});
