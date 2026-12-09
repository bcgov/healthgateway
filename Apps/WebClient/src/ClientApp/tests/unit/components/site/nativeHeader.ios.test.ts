import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import type {
    NativeStackHeaderItem,
    NativeStackHeaderItemCustom,
    NativeStackHeaderItemMenu,
    NativeStackHeaderItemMenuAction,
    NativeStackHeaderItemMenuSubmenu,
    NativeStackNavigationOptions,
} from "expo-router/native-stack";

import { useNativeHeaderItems } from "@/components/site/nativeHeaderItems";
import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { Path } from "@/constants/path";
import type { StackNavigation } from "@/navigation/stackBack";
import { useAppLockStore } from "@/stores/appLock.store";
import { useConfigStore } from "@/stores/config.store";
import { usePageRefreshStore } from "@/stores/pageRefresh.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter } from "@/test/expoRouterMock";
import {
    configFixture,
    resetStores,
    signInRegistered,
    updateStores,
} from "@/test/fixtures";
import { press, render, renderHook, screen } from "@/test/ui";

// native only (a .ts test): web has no native navigation bar

// a build number, for the update-required case (minimumBuild above it)
jest.mock("expo-constants", () => ({
    __esModule: true,
    default: { expoConfig: { version: "1.2.3", extra: { build: 57 } } },
}));

const rightItems = (options: NativeStackNavigationOptions) =>
    options.unstable_headerRightItems?.({}) ?? [];

const menuOf = (items: NativeStackHeaderItem[]) =>
    items.find((i) => i.type === "menu") as NativeStackHeaderItemMenu;

/** The UIMenu's inline sections, each its items' labels. */
const sectionLabels = (menu: NativeStackHeaderItemMenu) =>
    menu.menu.items.map((section) =>
        (section as NativeStackHeaderItemMenuSubmenu).items.map((i) => i.label)
    );

const find = (menu: NativeStackHeaderItemMenu, label: string) =>
    menu.menu.items
        .flatMap((s) => (s as NativeStackHeaderItemMenuSubmenu).items)
        .find((i) => i.label === label);

const renderLogo = async (options: NativeStackNavigationOptions) => {
    const left = options.unstable_headerLeftItems?.({}) ?? [];
    if (left.length === 0) {
        return null;
    }
    await render((left[0] as NativeStackHeaderItemCustom).element);
    return screen.queryByTestId("headerLogo");
};

describe("native navigation bar (iOS)", () => {
    beforeEach(() => {
        resetRouter(Path.Home);
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        setBreakpoint(402);
    });
    afterEach(() => {
        updateStores(() =>
            usePageRefreshStore.setState({
                refresh: undefined,
                refreshing: false,
            })
        );
        resetStores();
    });

    describe("items", () => {
        it("signed out: a gear opening the settings menu", async () => {
            const { result } = await renderHook(() => useNativeHeaderItems());
            const menu = menuOf(rightItems(result.current.menu));
            expect(menu.accessibilityLabel).toBe("Settings");
            expect(menu.icon).toEqual({ type: "sfSymbol", name: "gearshape" });
            expect(menu.menu.title).toBeUndefined();
            expect(sectionLabels(menu)[0]).toEqual([
                "Dark Mode",
                "Security",
                "Support",
            ]);
            for (const section of menu.menu.items) {
                expect(section).toEqual(
                    expect.objectContaining({ type: "submenu", inline: true })
                );
            }
        });

        it("signed in: a gear too (the initials are web's), opening the account menu titled with the name", async () => {
            signInRegistered();
            const { result } = await renderHook(() => useNativeHeaderItems());
            const menu = menuOf(rightItems(result.current.menu));
            expect(menu.icon).toEqual({ type: "sfSymbol", name: "gearshape" });
            expect(menu.label).not.toBe("DG");
            expect(menu.accessibilityLabel).toBe("Settings");
            expect(menu.menu.title).toBe("Dr Gateway");
            expect(sectionLabels(menu).slice(0, 3)).toEqual([
                ["Profile", "Dark Mode", "Security"],
                ["Support", "Feedback"],
                ["Log Out"],
            ]);
            expect(find(menu, "Log Out")).toEqual(
                expect.objectContaining({ destructive: true })
            );
        });

        it("Dark Mode is a one-choice submenu with the current appearance checked", async () => {
            const { result } = await renderHook(() => useNativeHeaderItems());
            const darkMode = find(
                menuOf(rightItems(result.current.menu)),
                "Dark Mode"
            ) as NativeStackHeaderItemMenuSubmenu;
            expect(darkMode.multiselectable).toBe(false);
            const choices = darkMode.items as NativeStackHeaderItemMenuAction[];
            expect(choices.map((c) => [c.label, c.state])).toEqual([
                ["On", "off"],
                ["Off", "on"],
                ["System", "off"],
            ]);
        });

        it("Refresh sits left of the menu on a page with pull to refresh, waiting while one runs", async () => {
            const refresh = () => undefined;
            usePageRefreshStore.setState({ refresh, refreshing: true });
            const { result } = await renderHook(() => useNativeHeaderItems());
            const items = rightItems(result.current.menu);
            expect(items.map((i) => i.type)).toEqual(["button", "menu"]);
            expect(items[0]).toEqual(
                expect.objectContaining({
                    accessibilityLabel: "Refresh",
                    icon: { type: "sfSymbol", name: "arrow.clockwise" },
                    disabled: true,
                    onPress: refresh,
                })
            );
        });

        it("no Refresh on a page without pull to refresh", async () => {
            const { result } = await renderHook(() => useNativeHeaderItems());
            expect(rightItems(result.current.menu).map((i) => i.type)).toEqual([
                "menu",
            ]);
        });

        it("takes the actions (and an open menu with them) away while the app is locked", async () => {
            signInRegistered();
            const { result } = await renderHook(() => useNativeHeaderItems());
            expect(rightItems(result.current.menu)).not.toHaveLength(0);
            updateStores(() => useAppLockStore.setState({ locked: true }));
            expect(rightItems(result.current.menu)).toEqual([]);
            updateStores(() => useAppLockStore.setState({ locked: false }));
            expect(rightItems(result.current.menu)).not.toHaveLength(0);
        });

        it("takes the actions away while an update is required", async () => {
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
            const { result } = await renderHook(() => useNativeHeaderItems());
            expect(rightItems(result.current.menu)).toEqual([]);
        });

        describe("over the app (the intro, the lock screen, Update required)", () => {
            it("only the settings menu, without the app's pages behind the screen, even signed in with a Refresh", async () => {
                signInRegistered();
                usePageRefreshStore.setState({
                    refresh: () => undefined,
                    refreshing: false,
                });
                const { result } = await renderHook(() =>
                    useNativeHeaderItems({ overApp: true })
                );
                const items = rightItems(result.current.menu);
                expect(items.map((i) => i.type)).toEqual(["menu"]);
                const menu = menuOf(items);
                expect(menu.accessibilityLabel).toBe("Settings");
                expect(menu.menu.title).toBeUndefined();
                expect(sectionLabels(menu)[0]).toEqual([
                    "Dark Mode",
                    "Support",
                ]);
            });

            it("keeps the menu while the app is locked or an update is required: it is on the screen that covers the app", async () => {
                const { result } = await renderHook(() =>
                    useNativeHeaderItems({ overApp: true })
                );
                updateStores(() => useAppLockStore.setState({ locked: true }));
                expect(rightItems(result.current.menu)).toHaveLength(1);
                updateStores(() => {
                    useAppLockStore.setState({ locked: false });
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
                    });
                });
                expect(rightItems(result.current.menu)).toHaveLength(1);
            });

            it("shows the logo, not a link, and only the settings menu on the bar, with no title or back button", async () => {
                const { result } = await renderHook(() =>
                    useNativeStackOptions({ overApp: true })
                );
                const o = result.current({ route: { name: "overApp" } });
                expect(o.headerShown).toBe(true);
                expect(o.headerBackVisible).toBe(false);
                expect(o.title).toBe("");
                expect(rightItems(o)).toHaveLength(1);
                const logo = await renderLogo(o);
                expect(logo).not.toBeNull();
                expect(logo?.props).not.toHaveProperty(
                    "accessibilityRole",
                    "link"
                );
            });
        });

        it("the logo links home on the app's own bars, without the shared glass background", async () => {
            const { result } = await renderHook(() => useNativeHeaderItems());
            expect(result.current.logo.unstable_headerLeftItems?.({})).toEqual([
                expect.objectContaining({
                    type: "custom",
                    hidesSharedBackground: true,
                }),
            ]);
            const logo = await renderLogo(result.current.logo);
            expect(logo?.props).toHaveProperty("accessibilityRole", "link");
            expect(logo?.props).toHaveProperty(
                "accessibilityLabel",
                "Go to Health Gateway home page"
            );
        });

        it("the drawn back button's options builder is the same function on every render", async () => {
            // `SettingsPage` sets it from a layout effect that depends on it; setting options renders the page again,
            // so a new function each render loops (Security from the gear, signed out: maximum update depth)
            const { result, rerender } = await renderHook(() =>
                useNativeHeaderItems()
            );
            const first = result.current.back;
            await rerender();
            expect(result.current.back).toBe(first);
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
            expect(o.unstable_headerLeftItems).toBeUndefined();
            expect(o.headerBackVisible).toBe(false);
            expect(o.title).toBe("Home");
            expect(rightItems(o)).not.toHaveLength(0);
            // no back button: the title keeps its leading place
            expect(o.headerBackButtonDisplayMode).toBeUndefined();
            expect(o.headerTitleAlign).toBeUndefined();
        });

        it("shows no back button on a stack's first page, even when an outer stack has a page beneath it", async () => {
            const root: StackNavigation = {
                getState: () => ({
                    type: "stack",
                    index: 1,
                    routes: [
                        { key: "pages", name: "(pages)" },
                        { key: "tabs", name: "(tabs)" },
                    ],
                }),
                getParent: () => undefined,
                goBack: () => undefined,
            };
            const route = { key: "h", name: "home" };
            const navigation: StackNavigation = {
                getState: () => ({ type: "stack", index: 0, routes: [route] }),
                getParent: () => root,
                goBack: () => undefined,
            };
            const { result } = await renderHook(() =>
                useNativeStackOptions({
                    roots: ["home"],
                    titles: { home: "Home" },
                })
            );
            const o = result.current({ route, navigation });
            expect(o.unstable_headerLeftItems).toBeUndefined();
            expect(o.headerBackVisible).toBe(false);
        });

        it("shows the logo on a stack's first page without a title", async () => {
            const o = await options("index", {});
            expect(o.title).toBe("");
            expect(o.headerBackVisible).toBe(false);
            expect(await renderLogo(o)).not.toBeNull();
        });

        it("shows no logo on a pushed page without a title: only the back button", async () => {
            const o = await options("entry", { roots: ["index"] });
            expect(o.title).toBe("");
            expect(o.unstable_headerLeftItems).toBeUndefined();
        });

        describe("on a window 960pt wide or more, where the page shows its title", () => {
            beforeEach(() => {
                setBreakpoint(1024);
            });

            it("keeps the title in the bar on a page that always shows it there (Security, Terms of Service)", async () => {
                const args = {
                    roots: [],
                    titles: { security: "Security", profile: "Profile" },
                    titleAlwaysInBar: ["security"],
                };
                expect((await options("security", args)).title).toBe(
                    "Security"
                );
                expect((await options("profile", args)).title).toBe("");
            });

            it("shows the logo instead of a stack's first page's title", async () => {
                const o = await options("home", {
                    roots: ["home"],
                    titles: { home: "Home" },
                });
                expect(o.title).toBe("");
                expect(await renderLogo(o)).not.toBeNull();
            });

            it("shows only the back button on a pushed page, still named for the page beneath", async () => {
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
                expect(o.unstable_headerLeftItems).toBeUndefined();
            });
        });

        it("shows a pushed page with its title, the menu and the stack's own back button", async () => {
            const o = await options("profile", {
                roots: ["home"],
                titles: { profile: "Profile" },
            });
            expect(o.unstable_headerLeftItems).toBeUndefined();
            expect(o.title).toBe("Profile");
            expect(rightItems(o)).not.toHaveLength(0);
            // only the chevron, still named for the page beneath to VoiceOver; the title centred
            expect(o.headerBackButtonDisplayMode).toBe("minimal");
            expect(o.headerTitleAlign).toBe("center");
        });

        it("names the back button for the page beneath", async () => {
            const { result } = await renderHook(() =>
                useNativeStackOptions({
                    roots: ["home"],
                    titles: {
                        home: "Home",
                        security: "Security",
                        termsOfService: "Terms of Service",
                    },
                })
            );
            const routes = [
                { key: "h", name: "home" },
                { key: "t", name: "termsOfService" },
                { key: "s", name: "security" },
            ];
            const navigation: StackNavigation = {
                getState: () => ({ type: "stack", index: 2, routes }),
                getParent: () => undefined,
                goBack: () => undefined,
            };
            expect(result.current({ route: routes[2], navigation })).toEqual(
                expect.objectContaining({
                    headerBackTitle: "Terms of Service",
                    headerBackButtonDisplayMode: "minimal",
                    headerTitleAlign: "center",
                })
            );
            expect(
                result.current({ route: routes[1], navigation }).headerBackTitle
            ).toBe("Home");
        });

        it("signed out, first in its stack over the page that opened it: a drawn back button named for that page", async () => {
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
            expect(o.headerBackButtonDisplayMode).toBe("minimal");
            expect(o.headerTitleAlign).toBe("center");
            const left = o.unstable_headerLeftItems?.({}) ?? [];
            expect(left).toHaveLength(1);
            await render((left[0] as NativeStackHeaderItemCustom).element);
            const back = screen.getByTestId("headerBackBtn");
            expect(back.props.accessibilityLabel).toBe("Back to Log In");
            // only the chevron: the page's own title sits beside it
            expect(screen.queryByText("Log In")).toBeNull();
            await press(back);
            expect(goBack).toHaveBeenCalledTimes(1);
        });

        it("no drawn back button when the page has nothing to go back to", async () => {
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
                result.current({ route, navigation }).unstable_headerLeftItems
            ).toBeUndefined();
        });

        it("a page the menu opens has no menu: back is the way out", async () => {
            const o = await options("profile", {
                roots: ["home"],
                withoutMenu: ["profile"],
            });
            expect(o.unstable_headerRightItems).toBeUndefined();
            expect(o.title).toBe("");
        });

        it("shows no back button on any page of a stack without roots (the pages outside the tabs)", async () => {
            const o = await options("registration", {
                titles: { registration: "Registration" },
            });
            expect(o.unstable_headerLeftItems).toBeUndefined();
            expect(o.headerBackVisible).toBe(false);
            expect(o.title).toBe("Registration");
        });

        it("a hidden route has no bar", async () => {
            const o = await options("loginCallback", {
                hidden: ["loginCallback"],
            });
            expect(o).toEqual({ headerShown: false });
        });

        it("the bar sits below the shell's banners without the status bar's height again (Android)", async () => {
            const o = await options("home", { roots: ["home"] });
            expect(o.unstable_nativeProps?.headerConfig).toEqual(
                expect.objectContaining({ disableTopInsetApplication: true })
            );
        });
    });
});
