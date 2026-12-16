import { describe, expect, it, jest } from "@jest/globals";

import { spaceToggleProps } from "@/utils/spaceToggle";

describe("spaceToggleProps", () => {
    it("nothing, even with a handler", () => {
        expect(spaceToggleProps(jest.fn())).toEqual({});
    });
});
