import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import {
    useColorScheme,
    useThemeColors,
    useThemePreference,
    useThemeVars,
} from "@/hooks/useTheme";
import { useThemeStore } from "@/stores/theme.store";
import {
    loadConfigWithDarkMode,
    resetStores,
    updateStores,
} from "@/test/fixtures";
import { renderHook } from "@/test/ui";
import { palettes } from "@/theme";

// The OS appearance as react-native(-web)'s useColorScheme reports it. Native imports it from "react-native";
// on web babel-preset-expo rewrites that import to react-native-web's per-export module, so mock both.
const mockOsScheme: { value: "light" | "dark" | null } = { value: "light" };
jest.mock("react-native", () => {
    const actual =
        jest.requireActual<typeof import("react-native")>("react-native");
    return new Proxy(actual, {
        get: (target, key) =>
            key === "useColorScheme"
                ? () => mockOsScheme.value
                : (Reflect.get(target, key) as unknown),
    });
});
jest.mock("react-native-web/dist/exports/useColorScheme", () => ({
    __esModule: true,
    default: () => mockOsScheme.value,
}));

const setPreference = (preference: "light" | "dark" | "system") =>
    updateStores(() => useThemeStore.setState({ preference }));

describe("useTheme", () => {
    beforeEach(() => loadConfigWithDarkMode(true));

    afterEach(() => {
        resetStores();
        setPreference("light");
        mockOsScheme.value = "light";
        jest.restoreAllMocks();
    });

    it("uses the stored light or dark preference regardless of the OS", async () => {
        mockOsScheme.value = "dark";
        setPreference("light");
        const hook = await renderHook(() => useColorScheme());
        expect(hook.result.current).toBe("light");
        setPreference("dark");
        await hook.rerender();
        expect(hook.result.current).toBe("dark");
    });

    it.each([
        ["dark", "dark"],
        ["light", "light"],
        [null, "light"],
    ] as const)(
        "system preference follows the OS (%s → %s)",
        async (os, expected) => {
            mockOsScheme.value = os;
            setPreference("system");
            const hook = await renderHook(() => useColorScheme());
            expect(hook.result.current).toBe(expected);
        }
    );

    it.each([
        ["off", false],
        ["left out", undefined],
    ] as const)(
        "shows light whatever the choice while the Dark Mode toggle is %s",
        async (_name, enabled) => {
            loadConfigWithDarkMode(enabled);
            mockOsScheme.value = "dark";
            setPreference("dark");
            const hook = await renderHook(() => useColorScheme());
            expect(hook.result.current).toBe("light");
            setPreference("system");
            await hook.rerender();
            expect(hook.result.current).toBe("light");
            expect(
                (await renderHook(() => useThemePreference())).result.current
            ).toBe("light");
        }
    );

    it("brings the stored choice back when the toggle is switched on", async () => {
        loadConfigWithDarkMode(false);
        setPreference("dark");
        const hook = await renderHook(() => useColorScheme());
        expect(hook.result.current).toBe("light");
        loadConfigWithDarkMode(true);
        await hook.rerender();
        expect(hook.result.current).toBe("dark");
        expect(useThemeStore.getState().preference).toBe("dark");
    });

    it("gives the palette and the CSS-variable style for the active scheme", async () => {
        setPreference("dark");
        const colors = await renderHook(() => useThemeColors());
        expect(colors.result.current).toBe(palettes.dark);
        const darkVars = (await renderHook(() => useThemeVars())).result
            .current;
        setPreference("light");
        const lightVars = (await renderHook(() => useThemeVars())).result
            .current;
        // one prebuilt style object per scheme (NativeWind vars() is opaque in Jest, so compare identity)
        expect(lightVars).not.toBe(darkVars);
        expect((await renderHook(() => useThemeVars())).result.current).toBe(
            lightVars
        );
    });
});
