import { afterAll, beforeAll, describe, expect, it, jest } from "@jest/globals";
import { Dimensions, Pressable, Text } from "react-native";

import { HgMenu } from "@/components/common/HgMenu";
import { expectNoAxeViolations } from "@/test/axe";
import { attrOf, press, pressKey, render, screen, waitFor } from "@/test/ui";

// react-native-web reports onLayout through a ResizeObserver, which jsdom lacks; the menu stays hidden until it has its
// height. This one reports each element once, as it's observed.
class StubResizeObserver {
    constructor(
        private readonly callback: (entries: { target: Element }[]) => void
    ) {}
    observe(target: Element) {
        this.callback([{ target }]);
    }
    unobserve() {}
    disconnect() {}
}

// jsdom's window has no height
const WINDOW_HEIGHT = 900;

/**
 * Puts every element's box at this rect (measureInWindow), gives it this height (the menu's onLayout), and makes the
 * window WINDOW_HEIGHT tall.
 */
function mockLayout(
    rect: { left: number; top: number; width: number; height: number },
    height: number
) {
    const box = jest
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockReturnValue({
            ...rect,
            x: rect.left,
            y: rect.top,
            right: rect.left + rect.width,
            bottom: rect.top + rect.height,
            toJSON: () => ({}),
        });
    const offsetHeight = jest
        .spyOn(HTMLElement.prototype, "offsetHeight", "get")
        .mockReturnValue(height);
    const get = Dimensions.get.bind(Dimensions);
    const dimensions = jest
        .spyOn(Dimensions, "get")
        .mockImplementation((dim) =>
            dim === "window" ? { ...get(dim), height: WINDOW_HEIGHT } : get(dim)
        );
    return () => {
        box.mockRestore();
        offsetHeight.mockRestore();
        dimensions.mockRestore();
    };
}

describe("HgMenu (v-menu port)", () => {
    beforeAll(() => {
        (window as { ResizeObserver?: unknown }).ResizeObserver =
            StubResizeObserver;
    });
    afterAll(() => {
        delete (window as { ResizeObserver?: unknown }).ResizeObserver;
    });

    it("the open menu's only tab stops are its items; the scrim behind them is none", async () => {
        await render(
            <HgMenu
                testID="menu"
                items={[
                    { title: "PDF", onPress: () => undefined },
                    { title: "CSV", onPress: () => undefined },
                ]}
            >
                {(open) => (
                    <Pressable testID="activator" onPress={open}>
                        <Text>Download Record</Text>
                    </Pressable>
                )}
            </HgMenu>
        );
        await press(screen.getByTestId("activator"));
        await waitFor(() => expect(screen.getByTestId("menu")).toBeTruthy());
        const scrim = screen.getByTestId("menu").parentElement as HTMLElement;
        expect(scrim.hasAttribute("tabindex")).toBe(false);
        const stops = [...scrim.querySelectorAll("[tabindex]")].map(
            (el) => `${el.getAttribute("tabindex")}:${el.textContent}`
        );
        expect(stops).toEqual(["0:PDF", "0:CSV"]);
    });

    it("the activator learns whether the menu is open; Down and Up move between the items; axe is clean", async () => {
        await render(
            <HgMenu
                testID="menu"
                items={[
                    { title: "PDF", testID: "pdf", onPress: () => undefined },
                    { title: "CSV", testID: "csv", onPress: () => undefined },
                ]}
            >
                {(open, isOpen) => (
                    <Pressable
                        testID="activator"
                        accessibilityRole="button"
                        aria-expanded={isOpen}
                        onPress={open}
                    >
                        <Text>Download Record</Text>
                    </Pressable>
                )}
            </HgMenu>
        );
        expect(attrOf(screen.getByTestId("activator"), "aria-expanded")).toBe(
            "false"
        );
        await press(screen.getByTestId("activator"));
        await waitFor(() => expect(screen.getByTestId("menu")).toBeTruthy());
        expect(attrOf(screen.getByTestId("activator"), "aria-expanded")).toBe(
            "true"
        );
        const menu = screen.getByTestId("menu");
        await pressKey(menu, "ArrowDown");
        expect(document.activeElement).toBe(screen.getByTestId("pdf"));
        await pressKey(menu, "ArrowDown");
        expect(document.activeElement).toBe(screen.getByTestId("csv"));
        await pressKey(menu, "ArrowDown");
        expect(document.activeElement).toBe(screen.getByTestId("pdf"));
        await pressKey(menu, "End");
        expect(document.activeElement).toBe(screen.getByTestId("csv"));
        await expectNoAxeViolations(menu);
    });

    it("an end-aligned menu lines up its right edge with the activator's and is as wide as its items", async () => {
        // the activator: 40 wide, its right edge 100 from the window's
        const windowWidth = Dimensions.get("window").width;
        const right = windowWidth - 100;
        const restore = mockLayout(
            { left: right - 40, top: 200, width: 40, height: 40 },
            120
        );
        try {
            await render(
                <HgMenu
                    testID="menu"
                    align="end"
                    items={[{ title: "Remove", onPress: () => undefined }]}
                >
                    {(open) => (
                        <Pressable testID="activator" onPress={open}>
                            <Text>⋮</Text>
                        </Pressable>
                    )}
                </HgMenu>
            );
            await press(screen.getByTestId("activator"));
            const menu = () => screen.getByTestId("menu").style;
            await waitFor(() => expect(menu().opacity).toBe("1"));
            // room below: it opens under the activator
            expect(menu().top).toBe("240px");
            expect(menu().right).toBe("100px");
            expect(menu().left).toBe("");
            // no fixed width: at least the activator's, then its items' (v-menu)
            expect(menu().minWidth).toBe("40px");
            expect(menu().width).toBe("");
        } finally {
            restore();
        }
    });

    it("opens above an activator at the bottom of the window, where there is no room below", async () => {
        // a full-screen dialog's action bar: the activator's bottom edge 20 from the window's, the menu 120 tall
        const restore = mockLayout(
            { left: 100, top: WINDOW_HEIGHT - 60, width: 40, height: 40 },
            120
        );
        try {
            await render(
                <HgMenu
                    testID="menu"
                    items={[
                        { title: "PDF", onPress: () => undefined },
                        { title: "CSV", onPress: () => undefined },
                        { title: "Excel", onPress: () => undefined },
                    ]}
                >
                    {(open) => (
                        <Pressable testID="activator" onPress={open}>
                            <Text>Download Record</Text>
                        </Pressable>
                    )}
                </HgMenu>
            );
            await press(screen.getByTestId("activator"));
            const menu = () => screen.getByTestId("menu").style;
            await waitFor(() => expect(menu().opacity).toBe("1"));
            expect(menu().top).toBe(`${WINDOW_HEIGHT - 60 - 120}px`);
        } finally {
            restore();
        }
    });
});
