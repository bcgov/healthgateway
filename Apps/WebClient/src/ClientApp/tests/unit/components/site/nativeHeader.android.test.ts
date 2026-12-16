import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import type { ReactElement } from "react";

import { appVersionText } from "@/components/common";
import { useNativeHeaderItems } from "@/components/site/nativeHeaderItems";
import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { Path } from "@/constants/path";
import {
    DEFAULT_BACK_TITLE,
    type StackNavigation,
} from "@/navigation/stackBack";
import { useAppLockStore } from "@/stores/appLock.store";
import { useConfigStore } from "@/stores/config.store";
import { useHeaderMenuStore } from "@/stores/headerMenu.store";
import { useNotificationStore } from "@/stores/notification.store";
import { usePageRefreshStore } from "@/stores/pageRefresh.store";
import { useThemeStore } from "@/stores/theme.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter } from "@/test/expoRouterMock";
import {
    configFixture,
    resetStores,
    signInRegistered,
    updateStores,
} from "@/test/fixtures";
import {
    composeButtons,
    composeLabelOf,
    composeMenuOf,
    composeTestIdOf,
    composeTexts,
    getComposeByTestId,
    isComposeMenuOpen,
    pressCompose,
    queryComposeByTestId,
    render,
    renderHook,
    screen,
    type UiElement,
} from "@/test/ui";

// a build number, for the update-required case (minimumBuild above it)
jest.mock("expo-constants", () => ({
    __esModule: true,
    default: { expoConfig: { version: "1.2.3", extra: { build: 57 } } },
}));
// the notification centre is switched off for release; switched on here so the bar's bell can be checked
jest.mock("@/stores/notification.store", () => ({
    ...jest.requireActual<object>("@/stores/notification.store"),
    NOTIFICATION_CENTRE_SWITCHED_ON: true,
}));

const DIVIDER = "---";

type HeaderSlot = NativeStackNavigationOptions["headerRight"];

/** Renders a bar slot's element (`headerRight`, `headerLeft`), as the native stack does. */
const renderSlot = async (slot: HeaderSlot) => {
    await render(slot?.({ canGoBack: false }) as ReactElement);
};

const renderBar = async (args: { overApp?: boolean } = {}) => {
    const { result } = await renderHook(() => useNativeHeaderItems(args));
    await renderSlot(result.current.menu.headerRight);
};

const buttonIds = () => composeButtons().map(composeTestIdOf);

/** A dropdown's lines, top to bottom: each entry's label (a submenu's own), and the dividers between sections. */
const menuLines = (trigger: UiElement): string[] =>
    (composeMenuOf(trigger)?.children ?? []).flatMap((child) => {
        if (typeof child === "string") {
            return [];
        }
        if ("onItemPressed" in child.props) {
            return composeTexts(child);
        }
        if ("expanded" in child.props) {
            const [entry] = child.children as UiElement[];
            return composeTexts(entry);
        }
        return [DIVIDER];
    });

const isChecked = (entry: UiElement) =>
    entry.queryAll((i) => i.props.contentDescription === "Selected").length > 0;

const requireUpdate = () =>
    useConfigStore.setState({
        config: {
            ...configFixture,
            webClient: {
                ...configFixture.webClient,
                mobile: {
                    ...configFixture.webClient.mobile,
                    minimumBuild: 58,
                },
            },
        },
        status: "loaded",
    });

describe("native navigation bar (Android)", () => {
    beforeEach(() => {
        resetRouter(Path.Home);
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        setBreakpoint(402);
    });
    afterEach(() => {
        updateStores(() => {
            usePageRefreshStore.setState({
                refresh: undefined,
                refreshing: false,
            });
            useAppLockStore.setState({ locked: false });
            useHeaderMenuStore.setState({ bellSeen: false });
            useNotificationStore.setState({ isNotificationCenterOpen: false });
        });
        resetStores();
    });

    describe("items", () => {
        it("signed out: a gear opening the settings menu", async () => {
            await renderBar();
            expect(buttonIds()).toEqual(["settingsMenuBtn"]);
            const gear = getComposeByTestId("settingsMenuBtn");
            expect(composeLabelOf(gear)).toBe("Settings");
            expect(queryComposeByTestId("profileUserName")).toBeNull();
            expect(menuLines(gear)).toEqual([
                "Dark Mode",
                "Security",
                "Support",
                DIVIDER,
                appVersionText(),
            ]);
        });

        it("the gear opens and closes its dropdown", async () => {
            await renderBar();
            const gear = getComposeByTestId("settingsMenuBtn");
            expect(isComposeMenuOpen(gear)).toBe(false);
            await pressCompose(gear);
            expect(isComposeMenuOpen(gear)).toBe(true);
            await pressCompose(getComposeByTestId("menu-btn-security-link"));
            expect(isComposeMenuOpen(gear)).toBe(false);
        });

        it("signed in: the bell and a gear too (the initials are web's), the name as the menu's first, inactive line", async () => {
            signInRegistered();
            await renderBar();
            expect(buttonIds()).toEqual([
                "notification-centre-button",
                "headerDropdownBtn",
            ]);
            const gear = getComposeByTestId("headerDropdownBtn");
            expect(composeLabelOf(gear)).toBe("Settings");
            expect(composeLabelOf(gear)).not.toBe("DG");
            expect(menuLines(gear)).toEqual([
                "Dr Gateway",
                DIVIDER,
                "Profile",
                "Dark Mode",
                "Security",
                DIVIDER,
                "Support",
                "Feedback",
                DIVIDER,
                "Log Out",
                DIVIDER,
                appVersionText(),
            ]);
            expect(getComposeByTestId("profileUserName").props.enabled).toBe(
                false
            );
            expect(getComposeByTestId("appVersion").props.enabled).toBe(false);
            expect(getComposeByTestId("logoutBtn").props.enabled).toBe(true);
        });

        it("the bell opens the notification centre", async () => {
            signInRegistered();
            await renderBar();
            const bell = getComposeByTestId("notification-centre-button");
            expect(composeLabelOf(bell)).toBe("Notifications");
            await pressCompose(bell);
            expect(
                useNotificationStore.getState().isNotificationCenterOpen
            ).toBe(true);
            expect(useHeaderMenuStore.getState().bellSeen).toBe(true);
        });

        it("Dark Mode opens a submenu of its choices, the current appearance checked", async () => {
            await renderBar();
            const darkMode = getComposeByTestId("menu-btn-dark-mode-link");
            expect(menuLines(darkMode)).toEqual(["On", "Off", "System"]);
            expect(
                ["dark-mode-on", "dark-mode-off", "dark-mode-system"].map(
                    (id) => isChecked(getComposeByTestId(id))
                )
            ).toEqual([false, true, false]);
            expect(isComposeMenuOpen(darkMode)).toBe(false);
            await pressCompose(darkMode);
            expect(isComposeMenuOpen(darkMode)).toBe(true);
        });

        it("a choice in a submenu closes the whole menu", async () => {
            await renderBar();
            const gear = getComposeByTestId("settingsMenuBtn");
            const darkMode = getComposeByTestId("menu-btn-dark-mode-link");
            await pressCompose(gear);
            await pressCompose(darkMode);
            await pressCompose(getComposeByTestId("dark-mode-off"));
            expect(useThemeStore.getState().preference).toBe("light");
            expect(isComposeMenuOpen(darkMode)).toBe(false);
            expect(isComposeMenuOpen(gear)).toBe(false);
        });

        it("Refresh sits left of the menu on a page with pull to refresh, waiting while one runs", async () => {
            const refresh = jest.fn();
            usePageRefreshStore.setState({ refresh, refreshing: true });
            await renderBar();
            expect(buttonIds()).toEqual([
                "headerRefreshBtn",
                "settingsMenuBtn",
            ]);
            const button = getComposeByTestId("headerRefreshBtn");
            expect(composeLabelOf(button)).toBe("Refresh");
            expect(button.props.enabled).toBe(false);
            await pressCompose(button);
            expect(refresh).not.toHaveBeenCalled();

            updateStores(() =>
                usePageRefreshStore.setState({ refreshing: false })
            );
            await pressCompose(getComposeByTestId("headerRefreshBtn"));
            expect(refresh).toHaveBeenCalledTimes(1);
        });

        it("no Refresh on a page without pull to refresh", async () => {
            await renderBar();
            expect(buttonIds()).toEqual(["settingsMenuBtn"]);
        });

        it("takes the actions (and an open menu with them) away while the app is locked", async () => {
            signInRegistered();
            await renderBar();
            await pressCompose(getComposeByTestId("headerDropdownBtn"));
            updateStores(() => useAppLockStore.setState({ locked: true }));
            expect(composeButtons()).toEqual([]);
            expect(queryComposeByTestId("logoutBtn")).toBeNull();
            updateStores(() => useAppLockStore.setState({ locked: false }));
            expect(composeButtons()).not.toHaveLength(0);
        });

        it("takes the actions away while an update is required", async () => {
            requireUpdate();
            await renderBar();
            expect(composeButtons()).toEqual([]);
        });

        describe("over the app (the intro, the lock screen, Update required)", () => {
            it("only the settings menu, without the app's pages behind the screen, even signed in with a Refresh", async () => {
                signInRegistered();
                usePageRefreshStore.setState({
                    refresh: () => undefined,
                    refreshing: false,
                });
                await renderBar({ overApp: true });
                expect(buttonIds()).toEqual(["settingsMenuBtn"]);
                const gear = getComposeByTestId("settingsMenuBtn");
                expect(composeLabelOf(gear)).toBe("Settings");
                expect(queryComposeByTestId("profileUserName")).toBeNull();
                expect(menuLines(gear)).toEqual([
                    "Dark Mode",
                    "Support",
                    DIVIDER,
                    appVersionText(),
                ]);
            });

            it("keeps the menu while the app is locked or an update is required: it is on the screen that covers the app", async () => {
                await renderBar({ overApp: true });
                updateStores(() => useAppLockStore.setState({ locked: true }));
                expect(buttonIds()).toEqual(["settingsMenuBtn"]);
                updateStores(() => {
                    useAppLockStore.setState({ locked: false });
                    requireUpdate();
                });
                expect(buttonIds()).toEqual(["settingsMenuBtn"]);
            });

            it("shows the logo, not a link, and only the settings menu on the bar, with no title or back button", async () => {
                const { result } = await renderHook(() =>
                    useNativeStackOptions({ overApp: true })
                );
                const o = result.current({ route: { name: "overApp" } });
                expect(o.headerShown).toBe(true);
                expect(o.headerBackVisible).toBe(false);
                expect(o.title).toBe("");
                await renderSlot(o.headerLeft);
                expect(
                    screen.getByTestId("headerLogo").props
                ).not.toHaveProperty("accessibilityRole", "link");
                await renderSlot(o.headerRight);
                expect(buttonIds()).toEqual(["settingsMenuBtn"]);
            });
        });

        it("the logo links home on the app's own bars", async () => {
            const { result } = await renderHook(() => useNativeHeaderItems());
            await renderSlot(result.current.logo.headerLeft);
            const logo = screen.getByTestId("headerLogo");
            expect(logo.props).toHaveProperty("accessibilityRole", "link");
            expect(logo.props).toHaveProperty(
                "accessibilityLabel",
                "Go to Health Gateway home page"
            );
        });

        it("the drawn back button's options builder is the same function on every render", async () => {
            // `SettingsPage` sets it from an effect that depends on it; setting options renders the page again, so a
            // new function each render loops
            const { result, rerender } = await renderHook(() =>
                useNativeHeaderItems()
            );
            const first = result.current.back;
            await rerender();
            expect(result.current.back).toBe(first);
        });

        it("the drawn back arrow has no label; its icon is named for the page it returns to", async () => {
            const goBack = jest.fn();
            const { result } = await renderHook(() => useNativeHeaderItems());
            await renderSlot(
                result.current.back({ label: "Log In", goBack }).headerLeft
            );
            const back = getComposeByTestId("headerBackBtn");
            expect(composeLabelOf(back)).toBe("Back to Log In");
            expect(composeTexts(back)).toEqual([]);
            await pressCompose(back);
            expect(goBack).toHaveBeenCalledTimes(1);
        });

        it("the drawn back arrow is just Back without a page to name", async () => {
            const { result } = await renderHook(() => useNativeHeaderItems());
            await renderSlot(
                result.current.back({
                    label: DEFAULT_BACK_TITLE,
                    goBack: () => undefined,
                }).headerLeft
            );
            expect(composeLabelOf(getComposeByTestId("headerBackBtn"))).toBe(
                DEFAULT_BACK_TITLE
            );
        });
    });

    describe("stack options", () => {
        const options = async (
            name: string,
            args: Parameters<typeof useNativeStackOptions>[0]
        ) => {
            const { result } = await renderHook(() =>
                useNativeStackOptions(args)
            );
            return result.current({ route: { name } });
        };

        it("shows a stack's first page with its title and the menu but no back button", async () => {
            const o = await options("home", {
                roots: ["home"],
                titles: { home: "Home" },
            });
            expect(o.headerShown).toBe(true);
            expect(o.headerBackVisible).toBe(false);
            expect(o.headerLeft).toBeUndefined();
            expect(o.title).toBe("Home");
            // no back arrow: the title keeps the platform's start alignment
            expect(o.headerTitleAlign).toBeUndefined();
            expect(o.headerBackButtonDisplayMode).toBeUndefined();
            await renderSlot(o.headerRight);
            expect(buttonIds()).toEqual(["settingsMenuBtn"]);
        });

        it("shows a pushed page with its title, the menu and a back button named for the page beneath", async () => {
            const home = { key: "h", name: "home" };
            const profile = { key: "p", name: "profile" };
            const navigation: StackNavigation = {
                getState: () => ({
                    type: "stack",
                    index: 1,
                    routes: [home, profile],
                }),
                getParent: () => undefined,
                goBack: () => undefined,
            };
            const { result } = await renderHook(() =>
                useNativeStackOptions({
                    roots: ["home"],
                    titles: { home: "Home", profile: "Profile" },
                })
            );
            const o = result.current({ route: profile, navigation });
            expect(o.headerLeft).toBeUndefined();
            expect(o.title).toBe("Profile");
            expect(o.headerBackTitle).toBe("Home");
            expect(o.headerTitleAlign).toBe("center");
            expect(o.headerBackButtonDisplayMode).toBe("minimal");
            await renderSlot(o.headerRight);
            expect(buttonIds()).toEqual(["settingsMenuBtn"]);
        });

        it("signed out, first in its stack over the page that opened it: a drawn back arrow named for that page", async () => {
            const goBack = jest.fn();
            const root: StackNavigation = {
                getState: () => ({
                    type: "stack",
                    index: 1,
                    routes: [
                        {
                            key: "pages",
                            name: "(pages)",
                            state: { routes: [{ name: "login" }] },
                        },
                        { key: "tabs", name: "(tabs)" },
                    ],
                }),
                getParent: () => undefined,
                goBack,
            };
            const route = { key: "s", name: "security" };
            const navigation: StackNavigation = {
                getState: () => ({ type: "stack", index: 0, routes: [route] }),
                getParent: () => root,
                goBack: () => undefined,
            };
            const { result } = await renderHook(() =>
                useNativeStackOptions({
                    roots: ["home"],
                    titles: { security: "Security" },
                    withoutMenu: ["security"],
                })
            );
            const o = result.current({ route, navigation });
            expect(o.title).toBe("Security");
            expect(o.headerTitleAlign).toBe("center");
            expect(o.headerBackButtonDisplayMode).toBe("minimal");
            await renderSlot(o.headerLeft);
            const back = getComposeByTestId("headerBackBtn");
            expect(composeLabelOf(back)).toBe("Back to Log In");
            await pressCompose(back);
            expect(goBack).toHaveBeenCalledTimes(1);
        });

        it("no drawn back arrow when the page has nothing to go back to", async () => {
            const route = { key: "s", name: "security" };
            const navigation: StackNavigation = {
                getState: () => ({ type: "stack", index: 0, routes: [route] }),
                getParent: () => undefined,
                goBack: () => undefined,
            };
            const { result } = await renderHook(() =>
                useNativeStackOptions({ roots: ["home"] })
            );
            expect(
                result.current({ route, navigation }).headerLeft
            ).toBeUndefined();
        });

        it("a page the menu opens has no menu: back is the way out", async () => {
            const o = await options("profile", {
                roots: ["home"],
                withoutMenu: ["profile"],
            });
            expect(o.headerRight).toBeUndefined();
        });

        it("shows the logo on a stack's first page without a title", async () => {
            const o = await options("index", {});
            expect(o.title).toBe("");
            expect(o.headerBackVisible).toBe(false);
            await renderSlot(o.headerLeft);
            expect(screen.getByTestId("headerLogo")).toBeTruthy();
        });

        it("shows no logo on a pushed page without a title: only the back arrow", async () => {
            const o = await options("entry", { roots: ["index"] });
            expect(o.title).toBe("");
            expect(o.headerLeft).toBeUndefined();
        });

        describe("on a window 960pt wide or more, where the page shows its title", () => {
            beforeEach(() => {
                setBreakpoint(1024);
            });

            it("leaves a title the iOS bar always shows (titleAlwaysInBar) on the page", async () => {
                const o = await options("security", {
                    roots: [],
                    titles: { security: "Security" },
                    titleAlwaysInBar: ["security"],
                });
                expect(o.title).toBe("");
            });

            it("shows the logo instead of a stack's first page's title", async () => {
                const o = await options("home", {
                    roots: ["home"],
                    titles: { home: "Home" },
                });
                expect(o.title).toBe("");
                await renderSlot(o.headerLeft);
                expect(screen.getByTestId("headerLogo")).toBeTruthy();
            });

            it("shows only the back arrow on a pushed page, still named for the page beneath", async () => {
                const routes = [
                    { key: "h", name: "home" },
                    { key: "p", name: "profile" },
                ];
                const navigation: StackNavigation = {
                    getState: () => ({ type: "stack", index: 1, routes }),
                    getParent: () => undefined,
                    goBack: () => undefined,
                };
                const { result } = await renderHook(() =>
                    useNativeStackOptions({
                        roots: ["home"],
                        titles: { home: "Home", profile: "Profile" },
                    })
                );
                const o = result.current({ route: routes[1], navigation });
                expect(o.title).toBe("");
                expect(o.headerBackTitle).toBe("Home");
                expect(o.headerLeft).toBeUndefined();
            });
        });

        it("the bar sits below the shell's banners without the status bar's height again", async () => {
            const o = await options("home", { roots: ["home"] });
            expect(o.unstable_nativeProps?.headerConfig).toEqual(
                expect.objectContaining({ disableTopInsetApplication: true })
            );
        });
    });
});
