import { jest } from "@jest/globals";
import {
    act,
    cleanup,
    fireEvent,
    render as rnRender,
    renderHook as rnRenderHook,
    type RenderResult,
    waitFor,
} from "@testing-library/react-native";
import {
    DefaultTheme,
    LocaleDirContext,
    ThemeProvider,
} from "expo-router/react-navigation";
import type { ReactElement } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

/**
 * One API for component tests on both Jest projects: this file drives React Native Testing Library on the
 * native project; `ui.web.ts` drives the DOM Testing Library on the web project (react-native-web renders DOM).
 * Keep tests to the queries both share: text, test id, role, label.
 */
export type UiElement = ReturnType<RenderResult["getByTestId"]>;

// The library's global `screen` does not rebind reliably across renders; keep the latest result here.
let current: RenderResult | undefined;
const q = () => {
    if (!current) {
        throw new Error("render() has not been called");
    }
    return current;
};

/**
 * Components under test may read safe-area insets; a provider with fixed metrics stands in for the app root, as does
 * the gesture handler root view, and the navigation theme and text direction expo-router's container gives the app
 * (`OverAppScreen`'s bar reads them, as the stacks' bars do).
 */
const withProviders = (ui: ReactElement) => (
    <GestureHandlerRootView>
        <SafeAreaProvider
            initialMetrics={{
                frame: { x: 0, y: 0, width: 390, height: 844 },
                insets: { top: 47, right: 0, bottom: 34, left: 0 },
            }}
        >
            <ThemeProvider value={DefaultTheme}>
                <LocaleDirContext.Provider value="ltr">
                    {ui}
                </LocaleDirContext.Provider>
            </ThemeProvider>
        </SafeAreaProvider>
    </GestureHandlerRootView>
);

/**
 * Let promise chains started by the last render or event (mocked service calls resolving, then setState)
 * finish inside act(), so React does not warn that an update "was not wrapped in act".
 */
export const settle = async () => {
    await act(async () => {
        for (let i = 0; i < 10; i++) {
            await Promise.resolve();
        }
    });
};

/** Run something that updates React outside the library's events (a gesture fired from a test) inside act(). */
export const inAct = async (fn: () => void) => {
    await act(async () => {
        fn();
        await Promise.resolve();
    });
};

export const render = async (ui: ReactElement) => {
    // unmount any earlier render first; the library's own after-each cleanup is not enough for `screen`
    // to rebind when a test renders more than once or files mix globals
    await cleanup();
    current = await rnRender(withProviders(ui));
    await settle();
};
/** Unmount what render() mounted (before a test resets stores a mounted component would react to). */
export const unmount = async () => {
    await cleanup();
};
export const screen = {
    getByText: (text: string | RegExp) => q().getByText(text),
    queryByText: (text: string | RegExp) => q().queryByText(text),
    getByTestId: (id: string) => q().getByTestId(id),
    queryByTestId: (id: string) => q().queryByTestId(id),
    getAllByTestId: (id: string | RegExp) => q().getAllByTestId(id),
    queryAllByTestId: (id: string | RegExp) => q().queryAllByTestId(id),
    getByRole: (role: string, name?: string | RegExp) =>
        q().getByRole(role, name ? { name } : undefined),
    getByLabelText: (label: string | RegExp) => q().getByLabelText(label),
    getAllByLabelText: (label: string | RegExp) => q().getAllByLabelText(label),
    queryByLabelText: (label: string | RegExp) => q().queryByLabelText(label),
};
/** A navigation bar item a page hands the platform, as far as tests read it: a UIKit bar button or its UIMenu. */
export interface NavigationBarItem {
    type?: string;
    accessibilityLabel?: string;
    menu?: { title?: string; items: NavigationBarMenuElement[] };
}
/** An action or submenu of a navigation bar item's UIMenu. */
export interface NavigationBarMenuElement {
    title?: string;
    items?: NavigationBarMenuElement[];
}
/**
 * Native: the right-hand items of the navigation bar on screen (`OverAppScreen`'s), as handed to react-native-screens:
 * UIKit bar items (iOS), not React elements, so no query finds them. Empty without a bar.
 */
export const navigationBarRightItems = (): NavigationBarItem[] => {
    const config = q().container.queryAll(
        (i) => i.type === "RNSScreenStackHeaderConfig"
    )[0];
    return (config?.props.headerRightBarButtonItems ??
        []) as NavigationBarItem[];
};
/** The titles in a navigation bar item's UIMenu, submenus' entries included, in order. */
export const navigationBarMenuTitles = (item: NavigationBarItem): string[] => {
    const walk = (elements: NavigationBarMenuElement[]): string[] =>
        elements.flatMap((e) => [
            ...(e.title ? [e.title] : []),
            ...walk(e.items ?? []),
        ]);
    return walk(item.menu?.items ?? []);
};
/**
 * Android: a Compose view's test id (`@expo/ui/jetpack-compose`). It is a `testID` modifier, which no query reads: every
 * Compose view renders as the same host component, its props as handed to Compose.
 */
export const composeTestIdOf = (el: UiElement): string | undefined =>
    (
        el.props.modifiers as { $type?: string; testID?: string }[] | undefined
    )?.find((m) => m.$type === "testID")?.testID;
/** Android: the Compose view with this test id, or null. A Compose menu's entries are mounted while it is closed. */
export const queryComposeByTestId = (id: string): UiElement | null =>
    q().container.queryAll((i) => composeTestIdOf(i) === id)[0] ?? null;
/** Android: the Compose view with this test id; throws when there is none. */
export const getComposeByTestId = (id: string): UiElement => {
    const el = queryComposeByTestId(id);
    if (!el) {
        throw new Error(`No Compose view with test id "${id}"`);
    }
    return el;
};
/** Android: the Compose buttons (`IconButton` and the like) in a view, or in everything rendered, in order. */
export const composeButtons = (within?: UiElement): UiElement[] =>
    (within ?? q().container).queryAll((i) => "onButtonPressed" in i.props);
/** Android: the text of the Compose `Text` views in a Compose view, its own included, in order. */
export const composeTexts = (el: UiElement): string[] =>
    el
        .queryAll((i) => typeof i.props.text === "string", {
            includeSelf: true,
        })
        .map((i) => i.props.text as string);
/** Android: the content description of the first Compose `Icon` in a Compose view: an icon button's name. */
export const composeLabelOf = (el: UiElement): string | undefined =>
    el.queryAll((i) => typeof i.props.contentDescription === "string", {
        includeSelf: true,
    })[0]?.props.contentDescription as string | undefined;
/** Android: click a Compose button or menu entry (`onClick`); a disabled one ignores it, as in Compose. */
export const pressCompose = async (el: UiElement) => {
    const onClick = (el.props.onButtonPressed ?? el.props.onItemPressed) as
        (() => void) | undefined;
    if (el.props.enabled !== false && onClick) {
        await inAct(onClick);
    }
    await settle();
};
/** Android: the `DropdownMenu.Items` of the Compose dropdown a trigger (button or submenu entry) opens. */
export const composeMenuOf = (trigger: UiElement): UiElement | undefined =>
    trigger.parent?.children.find(
        (c): c is UiElement =>
            typeof c !== "string" && c.props.slotName === "items"
    );
/** Android: whether the Compose dropdown a trigger opens is open. */
export const isComposeMenuOpen = (trigger: UiElement): boolean =>
    composeMenuOf(trigger)?.parent?.props.expanded === true;
/**
 * Android: the Compose buttons on the right of the navigation bar on screen (`OverAppScreen`'s), in order: the bell,
 * Refresh and the gear. Empty without a bar.
 */
export const navigationBarRightButtons = (): UiElement[] => {
    const right = q().container.queryAll(
        (i) =>
            i.type === "RNSScreenStackHeaderSubview" && i.props.type === "right"
    )[0];
    return right ? composeButtons(right) : [];
};
/** Android: the texts of the entries in the Compose dropdown a trigger opens, its submenus' entries included, in order. */
export const composeMenuTexts = (trigger: UiElement): string[] => {
    const menu = composeMenuOf(trigger);
    return menu ? composeTexts(menu) : [];
};
/** Whether an element with this test id is mounted, shown or not (Cypress `exist`, not `be.visible`). */
export const existsByTestId = (id: string) =>
    q().queryByTestId(id, { includeHiddenElements: true }) !== null;
/** An element by test id even when it is hidden from the screen reader (a decorative icon, a closed drawer). */
export const getHiddenByTestId = (id: string) =>
    q().getByTestId(id, { includeHiddenElements: true });

export const press = async (el: UiElement) => {
    await fireEvent.press(el);
    await settle();
};
export const changeText = async (el: UiElement, text: string) => {
    await fireEvent.changeText(el, text);
    await settle();
};
export const focus = async (el: UiElement) => {
    await fireEvent(el, "focus");
    await settle();
};
// Jest lays nothing out, so tests fire onLayout themselves
export const fireLayout = async (
    el: UiElement,
    layout: { x?: number; y?: number; width?: number; height: number }
) => {
    await fireEvent(el, "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 0, ...layout } },
    });
    await settle();
};
/** Switch state (RN Switch: `value` on iOS, `on` on Android). */
export const isOn = (el: UiElement) =>
    el.props.value === true || el.props.on === true;
/** Flip a switch as a user would. */
export const toggleSwitch = async (el: UiElement) => {
    await fireEvent(el, "valueChange", !isOn(el));
    await settle();
};
/** The HTML id a Cypress `#id` selector finds (RN `nativeID`). */
export const idOf = (el: UiElement) => el.props.nativeID as string | undefined;
/** An HTML attribute (web only; native has none, so undefined). */
export const attrOf = (_el: UiElement, _name: string): string | undefined =>
    undefined;
// accessibilityRole names that ARIA, and so the web's roleOf, calls otherwise
const ariaRoles: Readonly<Record<string, string>> = {
    image: "img",
    header: "heading",
};
/** The element's role by its ARIA name ("img", "heading", "status"…), undefined when it has none. */
export const roleOf = (el: UiElement): string | undefined => {
    const role = (el.props.role ?? el.props.accessibilityRole) as
        string | undefined;
    return role === undefined ? undefined : (ariaRoles[role] ?? role);
};
/** The name a label gives the element for the screen reader, undefined when it has none. */
export const labelOf = (el: UiElement): string | undefined =>
    (el.props["aria-label"] ?? el.props.accessibilityLabel) as
        string | undefined;
/** Whether the screen reader skips the element: it is no accessibility element on iOS or Android, or an ancestor hides it. */
export const isHiddenFromScreenReader = (el: UiElement): boolean => {
    if (
        el.props.accessible === false &&
        el.props.importantForAccessibility === "no"
    ) {
        return true;
    }
    for (let node: UiElement | null = el; node; node = node.parent) {
        if (
            node.props["aria-hidden"] === true ||
            node.props.accessibilityElementsHidden === true ||
            node.props.importantForAccessibility === "no-hide-descendants"
        ) {
            return true;
        }
    }
    return false;
};
// style properties CSS writes without a unit
const unitless = new Set([
    "aspectRatio",
    "flex",
    "flexGrow",
    "flexShrink",
    "fontWeight",
    "opacity",
    "zIndex",
]);
/** One of the element's style properties, as CSS writes it ("90px"); undefined when it is not set. */
export const styleOf = (
    el: UiElement,
    property: string
): string | undefined => {
    const style = (StyleSheet.flatten(el.props.style as never) ?? {}) as Record<
        string,
        string | number | undefined
    >;
    const value = style[property];
    if (value === undefined || value === null) {
        return undefined;
    }
    return typeof value === "number" && !unitless.has(property)
        ? `${value}px`
        : String(value);
};
/** The host element the given one sits in, or null at the top. */
export const parentOf = (el: UiElement): UiElement | null => {
    let node = el.parent;
    while (node && typeof node.type !== "string") {
        node = node.parent;
    }
    return node;
};
/** Every heading's level in tree order: a check that the outline never skips a level (WCAG 1.3.1). */
export const headingLevels = (): number[] =>
    q()
        .getAllByRole("header", { includeHiddenElements: true })
        .map((h) => Number(h.props["aria-level"] ?? 1));
/** The heading level a header role is exposed at (`aria-level`), undefined when it is not a header. */
export const headingLevelOf = (el: UiElement): number | undefined =>
    el.props.accessibilityRole === "header" || el.props.role === "heading"
        ? (el.props["aria-level"] as number | undefined)
        : undefined;
/** Rendered text of an element and its descendants. */
/** Whether the element casts a shadow (the port's v-card elevation: `boxShadow`, or `elevation` on Android before 9). */
export const hasShadow = (el: UiElement): boolean => {
    const style = (StyleSheet.flatten(el.props.style as never) ?? {}) as {
        boxShadow?: unknown;
        elevation?: number;
    };
    return Boolean(style.boxShadow) || (style.elevation ?? 0) > 0;
};
export const textOf = (el: UiElement): string => {
    const walk = (node: unknown): string =>
        typeof node === "string" || typeof node === "number"
            ? String(node)
            : Array.isArray(node)
              ? node.map(walk).join("")
              : node && typeof node === "object" && "props" in node
                ? walk(
                      (node as { props: { children?: unknown } }).props.children
                  )
                : "";
    return walk(el.props.children);
};
/** Whether the element (or, on web, its subtree) contains a native input. */
export const containsInput = (el: UiElement) =>
    typeof el.props.onChangeText === "function";
export const isWithin = (el: UiElement, ancestor: UiElement): boolean => {
    for (let node: UiElement | null = el; node; node = node.parent) {
        if (node === ancestor) {
            return true;
        }
    }
    return false;
};
/** The current text of a text field (the input itself carries the test id on native). */
export const inputValue = (el: UiElement): string =>
    String(el.props.value ?? "");
const accessibilityState = (el: UiElement) =>
    el.props.accessibilityState as
        | { disabled?: boolean; selected?: boolean; checked?: boolean }
        | undefined;
export const isDisabled = (el: UiElement) =>
    el.props.disabled === true ||
    accessibilityState(el)?.disabled === true ||
    el.props["aria-disabled"] === true;
export const isSelected = (el: UiElement) =>
    accessibilityState(el)?.selected === true ||
    el.props["aria-selected"] === true;
export const isChecked = (el: UiElement) =>
    accessibilityState(el)?.checked === true ||
    el.props["aria-checked"] === true;
export const renderHook = async <T,>(hook: () => T) => {
    await cleanup();
    const r = await rnRenderHook(hook);
    await settle();
    return {
        result: r.result as { current: T },
        rerender: async () => {
            await r.rerender(undefined);
            await settle();
        },
        unmount: async () => {
            await r.unmount();
        },
    };
};
/** Advance fake timers inside act() and let the promises they start settle. */
export const advanceTimers = async (ms: number) => {
    await act(async () => {
        jest.advanceTimersByTime(ms);
        await Promise.resolve();
    });
};
/** The HTML tag the element renders as (web only; undefined on native). */
export const tagOf = (_el: UiElement): string | undefined => undefined;
/** A key pressed and released on the element (web only: native has no keyboard, so nothing happens). */
export const pressKey = async (_el: UiElement, _key: string) => {
    await settle();
};
/** Web: click and report whether the browser would still follow the element; native has no default, so true. */
export const pressKeepsDefault = async (el: UiElement): Promise<boolean> => {
    await press(el);
    return true;
};
export { waitFor };

/** Whether an expandable entry (`aria-expanded`) is open. */
export const isExpanded = (el: UiElement) =>
    el.props["aria-expanded"] === true ||
    (el.props.accessibilityState as { expanded?: boolean } | undefined)
        ?.expanded === true;
