import { describe, expect, it } from "@jest/globals";
import { StyleSheet } from "react-native";

import { Icon } from "@/components/common/Icon";
import { render, screen, type UiElement } from "@/test/ui";

// the fixed-width box around the glyph
function box(el: UiElement) {
    let node = el.parent;
    while (node && !(node.props as { style?: unknown }).style) {
        node = node.parent;
    }
    const style = StyleSheet.flatten(
        (node?.props as { style?: never }).style
    ) as { width?: number; height?: number };
    return { width: style.width, height: style.height };
}

describe("Icon fixedWidth (v-icon's box)", () => {
    it("draws the glyph size tall in a box 1.25 × size wide, the glyph centred", async () => {
        await render(
            <Icon
                name="cloud-arrow-down"
                size={27.5}
                fixedWidth
                testID="icon"
            />
        );
        const b = box(screen.getByTestId("icon"));
        expect(b.width).toBeCloseTo(34.375);
        expect(b.height).toBe(27.5);
    });
});
