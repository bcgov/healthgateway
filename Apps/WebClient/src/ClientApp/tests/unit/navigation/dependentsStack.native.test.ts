import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { render } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import type { Dependent } from "@/models/dependent";
import { useDependentStore } from "@/stores/dependent.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores } from "@/test/fixtures";

type ScreenOptions = (props: { route: { params?: object } }) => {
    title?: string;
};

const screens: { name: string; options?: unknown }[] = [];
jest.mock("expo-router", () => {
    const Stack = ({ children }: { children?: ReactNode }) => children ?? null;
    function Screen(props: { name: string; options?: unknown }) {
        screens.push(props);
        return null;
    }
    Stack.Screen = Screen;
    return { Stack, useIsFocused: () => true };
});
// useNativeStackOptions has its own tests; these cover only the title the layout sets
jest.mock("@/components/site/useNativeStackOptions", () => ({
    useNativeStackOptions: () => () => ({}),
}));

// eslint-disable-next-line import/first
import DependentsStackLayout from "@/app/(tabs)/dependents/_layout";

const timelineTitle = (id: string) => {
    const screen = screens.filter((s) => s.name === "[id]/timeline").pop();
    return (screen?.options as ScreenOptions)({ route: { params: { id } } })
        .title;
};

const dependent: Dependent = {
    ownerId: "KID",
    delegateId: "ME",
    totalDelegateCount: 1,
    reasonCode: 0,
    version: 1,
    dependentInformation: {
        hdid: "KID",
        PHN: "PHNKID",
        firstname: "Sam",
        lastname: "Testfive",
        dateOfBirth: "2020-01-01",
    },
};

describe("Dependents tab stack", () => {
    beforeEach(() => {
        setBreakpoint(402);
    });
    afterEach(() => {
        screens.length = 0;
        resetStores();
    });

    it("titles a dependent's timeline with the dependent's name", async () => {
        useDependentStore.setState({ dependents: [dependent] });
        await render(createElement(DependentsStackLayout));
        expect(timelineTitle("KID")).toBe("Sam T");
    });

    it("leaves the dependent's name out of the bar on a window 960pt wide or more", async () => {
        setBreakpoint(1024);
        useDependentStore.setState({ dependents: [dependent] });
        await render(createElement(DependentsStackLayout));
        expect(timelineTitle("KID")).toBeUndefined();
    });
});
