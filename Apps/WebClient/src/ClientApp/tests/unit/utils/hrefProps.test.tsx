import { describe, expect, it } from "@jest/globals";

import { hrefProps } from "@/utils/hrefProps";

describe("hrefProps", () => {
    it("nothing without a destination", () => {
        expect(hrefProps(undefined)).toEqual({});
    });
});
