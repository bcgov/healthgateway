import { describe, expect, it } from "@jest/globals";

import { HgAlert } from "@/components/common/HgAlert";
import { Icon } from "@/components/common/Icon";
import { render, screen } from "@/test/ui";

// the svg's width, height and viewBox
function box(el: HTMLElement) {
    const svg = el as unknown as SVGElement;
    return {
        width: Number(svg.getAttribute("width")),
        height: Number(svg.getAttribute("height")),
        viewBox: svg.getAttribute("viewBox"),
    };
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
        // cloud-arrow-down is 576 by 512: the box is 640 wide, so the glyph starts 32 in
        expect(b.viewBox).toBe("-32 0 640 512");
    });

    // Native: the font centres the glyph in its box, so only the svg's viewBox needs checking
    it("centres a narrower glyph in the same box", async () => {
        await render(<Icon name="xmark" size={15} fixedWidth testID="icon" />);
        const b = box(screen.getByTestId("icon"));
        expect(b.width).toBeCloseTo(18.75);
        expect(b.height).toBe(15);
        // xmark is 384 by 512: the box is 640 wide, so the glyph starts 128 in
        expect(b.viewBox).toBe("-128 0 640 512");
    });

    it("leaves the square icon as it was without the prop", async () => {
        await render(<Icon name="cloud-arrow-down" size={20} testID="icon" />);
        const b = box(screen.getByTestId("icon"));
        expect([b.width, b.height, b.viewBox]).toEqual([20, 20, "0 0 576 512"]);
    });
});

describe("Icon overflow", () => {
    it("draws the parts of a glyph outside its viewBox", async () => {
        // the lock's shackle starts 32 units above its 512-tall viewBox
        await render(<Icon name="lock" size={16} testID="icon" />);
        const { overflowX, overflowY } = getComputedStyle(
            screen.getByTestId("icon")
        );
        expect([overflowX, overflowY]).toEqual(["visible", "visible"]);
    });
});

describe("HgAlert icons (v-alert)", () => {
    it("has the 28px prepend icon and a 15px close icon in a 32 by 32 button", async () => {
        await render(
            <HgAlert
                type="info"
                text="Complete your profile"
                closable
                onClose={() => undefined}
                testID="alert"
            />
        );
        const svgs = screen.getByTestId("alert").querySelectorAll("svg");
        expect(svgs[0].getAttribute("height")).toBe("28");
        expect(svgs[0].getAttribute("width")).toBe("35");
        expect(svgs[1].getAttribute("height")).toBe("15");
        const close = screen.getByLabelText("Close");
        expect(close.contains(svgs[1])).toBe(true);
    });
});
