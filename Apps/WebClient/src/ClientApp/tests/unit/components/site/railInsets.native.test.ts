import { describe, expect, it, jest } from "@jest/globals";
import { within } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppShell } from "@/components/site/AppShell";
import { PageScroll } from "@/components/site/PageScroll";
import { render, screen } from "@/test/ui";

jest.mock("react-native-safe-area-context", () => {
    const actual = jest.requireActual<
        typeof import("react-native-safe-area-context")
    >("react-native-safe-area-context");
    const react = jest.requireActual<typeof import("react")>("react");
    const native =
        jest.requireActual<typeof import("react-native")>("react-native");
    return {
        ...actual,
        // iPhone Duo in landscape: the rail on one side, the camera on the other
        useSafeAreaInsets: () => ({ top: 0, bottom: 21, left: 59, right: 59 }),
        SafeAreaView: ({
            edges,
            children,
        }: {
            edges: string[];
            children: ReactNode;
        }) =>
            react.createElement(
                native.View,
                { testID: `safe-${edges.join("-")}` },
                children
            ),
    };
});
jest.mock("@/components/site/DevBanner", () => ({ DevBanner: () => null }));
jest.mock("@/components/site/SessionBanner", () => {
    const react = jest.requireActual<typeof import("react")>("react");
    const native =
        jest.requireActual<typeof import("react-native")>("react-native");
    return {
        SessionBanner: () =>
            react.createElement(native.Text, { testID: "banner" }, "banner"),
    };
});
jest.mock("@/components/site/HeaderMenuDialogs", () => ({
    HeaderMenuDialogs: () => null,
}));
jest.mock("@/components/site/IdleTimeout", () => ({ IdleTimeout: () => null }));

describe("iPhone Duo's vertical rail", () => {
    const shell = () =>
        render(
            createElement(
                AppShell,
                null,
                createElement(View, { testID: "routes" })
            )
        );

    /** The side padding of the element and everything above it, as the shell pads with the insets (`AppShell`). */
    const sidePadding = (testID: string) => {
        const paddings: number[] = [];
        let node: ReturnType<typeof screen.getByTestId> | null =
            screen.getByTestId(testID);
        while (node) {
            const style = StyleSheet.flatten(
                (node.props as { style?: unknown }).style as never
            ) as { paddingLeft?: number; paddingRight?: number } | undefined;
            paddings.push(style?.paddingLeft ?? 0, style?.paddingRight ?? 0);
            node = node.parent;
        }
        return paddings;
    };

    it("the routes reach the sides, so the tab bar can move into the rail", async () => {
        await shell();
        expect(sidePadding("routes").every((p) => p === 0)).toBe(true);
    });

    it("the shell's own banners stay clear of it", async () => {
        await shell();
        expect(sidePadding("banner").filter((p) => p === 59)).toHaveLength(2);
    });

    it("each page's content stays clear of it", async () => {
        await render(
            createElement(
                PageScroll,
                null,
                createElement(Text, { testID: "content" }, "content")
            )
        );
        expect(
            within(screen.getByTestId("safe-left-right")).getByTestId("content")
        ).toBeTruthy();
    });
});
