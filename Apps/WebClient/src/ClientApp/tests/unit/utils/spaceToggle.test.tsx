import { describe, expect, it } from "@jest/globals";

import { spaceToggleProps } from "@/utils/spaceToggle";

describe("spaceToggleProps", () => {
    it("nothing while disabled or without a handler", () => {
        expect(spaceToggleProps(() => undefined, true)).toEqual({});
        expect(spaceToggleProps(undefined)).toEqual({});
    });
});
