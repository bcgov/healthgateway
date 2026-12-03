import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent } from "@testing-library/react";

import { HgButton } from "@/components/common/HgButton";
import { render, screen, settle, type UiElement } from "@/test/ui";

// the prepend icon's box (Vuetify's v-btn__prepend), the svg's parent
const iconBoxOf = (el: UiElement) =>
    el.querySelector("svg")!.parentElement!.style;

describe("HgButton", () => {
    it("puts the icon in Vuetify's 22.5px box, 8px from the label and 4px into the padding unless slim", async () => {
        await render(
            <>
                <HgButton text="Log in" icon="plus" testID="normal" />
                <HgButton text="Log in" icon="plus" slim testID="slim" />
            </>
        );
        const normal = iconBoxOf(screen.getByTestId("normal"));
        expect(normal.width).toBe("22.5px");
        expect(normal.marginLeft).toBe("-4px");
        expect(normal.marginRight).toBe("8px");
        expect(iconBoxOf(screen.getByTestId("slim")).marginLeft).toBe("0px");
    });

    it("passes the caller's hover and focus handlers through", async () => {
        const onHoverIn = jest.fn();
        const onFocus = jest.fn();
        await render(
            <HgButton
                text="Register"
                testID="btn"
                onHoverIn={onHoverIn}
                onFocus={onFocus}
            />
        );
        const button = screen.getByTestId("btn");
        fireEvent.mouseEnter(button);
        fireEvent.focus(button);
        await settle();
        expect(onHoverIn).toHaveBeenCalledTimes(1);
        expect(onFocus).toHaveBeenCalledTimes(1);
    });
});
