import { describe, expect, it } from "@jest/globals";

import { Icon } from "@/components/common/Icon";
import {
    isHiddenFromScreenReader,
    labelOf,
    render,
    roleOf,
    screen,
} from "@/test/ui";

describe("Icon accessibility", () => {
    it("is decorative by default: hidden from the screen reader, with no role", async () => {
        await render(<Icon name="bars" size={16} testID="icon" />);
        const icon = screen.getByTestId("icon");
        expect(isHiddenFromScreenReader(icon)).toBe(true);
        expect(roleOf(icon)).toBeUndefined();
    });

    it("with a label it is an image with that name", async () => {
        await render(
            <Icon
                name="circle-check"
                size={16}
                accessibilityLabel="Verified"
                testID="icon"
            />
        );
        const icon = screen.getByTestId("icon");
        expect(roleOf(icon)).toBe("img");
        expect(labelOf(icon)).toBe("Verified");
        expect(isHiddenFromScreenReader(icon)).toBe(false);
    });
});
