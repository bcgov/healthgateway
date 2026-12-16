import { describe, expect, it, jest } from "@jest/globals";

import { spaceToggleProps } from "@/utils/spaceToggle";

const keyEvent = (key: string, repeat = false) => ({
    key,
    repeat,
    preventDefault: jest.fn(),
});

describe("spaceToggleProps", () => {
    it("toggles on Space (not on a held key, not on other keys) and keeps the page from scrolling", () => {
        const onToggle = jest.fn();
        const props = spaceToggleProps(onToggle) as {
            onKeyDown?: (e: ReturnType<typeof keyEvent>) => void;
        };
        const space = keyEvent(" ");
        props.onKeyDown?.(space);
        expect(onToggle).toHaveBeenCalledTimes(1);
        expect(space.preventDefault).toHaveBeenCalled();
        props.onKeyDown?.(keyEvent("Spacebar"));
        expect(onToggle).toHaveBeenCalledTimes(2);
        const held = keyEvent(" ", true);
        props.onKeyDown?.(held);
        expect(onToggle).toHaveBeenCalledTimes(2);
        expect(held.preventDefault).toHaveBeenCalled();
        const enter = keyEvent("Enter");
        props.onKeyDown?.(enter);
        expect(onToggle).toHaveBeenCalledTimes(2);
        expect(enter.preventDefault).not.toHaveBeenCalled();
    });
});
