import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import { Platform } from "react-native";

import { useBreakpoint } from "@/hooks/useBreakpoint";
import { useThemeColors } from "@/hooks/useTheme";
import {
    outerBack,
    routeBeneath,
    type StackNavigation,
} from "@/navigation/stackBack";
import { fonts } from "@/theme";

import { useNativeHeaderItems } from "./nativeHeaderItems";

interface Options {
    /**
     * The routes a stack starts on, which have no back button. Omitted: every route is one (the pages outside the tabs,
     * which replace one another).
     */
    roots?: readonly string[];
    /** The titles of the stack's pages by route name, for each page's own bar and the back button's label to it. */
    titles?: Readonly<Record<string, string>>;
    /** Routes shown with no navigation bar at all. */
    hidden?: readonly string[];
    /**
     * Routes whose bar has only the back button and title: no account menu (nor Refresh), which would offer the page
     * itself again (Profile, Security).
     */
    withoutMenu?: readonly string[];
    /**
     * iOS: routes whose title is in the bar at every window width, not only under 960pt (Security, Terms of Service);
     * their page leaves it off (`PageTitle`'s `alwaysInBarOnIOS`).
     */
    titleAlwaysInBar?: readonly string[];
    /**
     * Whether the bar is on a screen that covers the app (`OverAppScreen`: the intro, the lock screen, Update
     * required), where the logo isn't a link and the settings menu leaves out the app's pages behind it.
     */
    overApp?: boolean;
}

/**
 * Returns the screen options for the navigation bar every stack shows, under the shell's banners (stated deviation: the
 * web client's app bar is one header over every page). A pushed page gets a back button named for the page beneath; a
 * stack's first page has none. On a page with a back button, iOS shows only the chevron (still named for the page beneath
 * to VoiceOver) and Android centres the title, as on iOS (owner, 2026-12-08). On windows under 960pt wide (`titleInHeader`) the bar shows the page's title, and wider
 * windows show it on the page. A bar with no title or back button shows the logo. On the right are the page's Refresh
 * (when it has pull to refresh) and the account or settings menu, except on the pages that menu opens. A pushed page
 * first in its own stack (signed out, Security or Terms of Service over the page that opened them) gets a back button
 * drawn by the bar (`outerBack`).
 * @param options The stack's routes and titles, and the kind of screen it's on.
 * @returns A `screenOptions` function for the stack.
 */
export function useNativeStackOptions({
    roots,
    titles = {},
    hidden = [],
    withoutMenu = [],
    titleAlwaysInBar = [],
    overApp = false,
}: Options = {}) {
    const colors = useThemeColors();
    const { titleInHeader } = useBreakpoint();
    const { logo, menu, back } = useNativeHeaderItems({ overApp });
    const base: NativeStackNavigationOptions = {
        headerShown: true,
        headerStyle: { backgroundColor: colors["app-bar"] },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: fonts.bold, color: colors["bc-black"] },
        headerBackTitleStyle: { fontFamily: fonts.regular },
        headerShadowVisible: true,
        // Android: the shell already holds the bar below the status bar (and the environment banner); left alone, the
        // bar would leave the status bar's height again above itself
        unstable_nativeProps: {
            headerConfig: { disableTopInsetApplication: true },
        },
    };

    return ({
        route,
        navigation,
    }: {
        route: { name: string; key?: string };
        navigation?: StackNavigation;
    }): NativeStackNavigationOptions => {
        if (hidden.includes(route.name)) {
            return { headerShown: false };
        }
        const right = withoutMenu.includes(route.name) ? {} : menu;
        const inBar =
            titleInHeader ||
            (Platform.OS === "ios" && titleAlwaysInBar.includes(route.name));
        const title = inBar ? (titles[route.name] ?? "") : "";
        if (roots === undefined || roots.includes(route.name)) {
            return {
                ...base,
                ...right,
                ...(title ? {} : logo),
                title,
                headerBackVisible: false,
            };
        }
        const outer = outerBack(route, navigation);
        const beneath = routeBeneath(route, navigation);
        return {
            ...base,
            ...right,
            ...(outer ? back(outer) : {}),
            title,
            headerBackButtonDisplayMode: "minimal",
            headerTitleAlign: "center",
            headerBackTitle:
                beneath === undefined ? undefined : titles[beneath],
        };
    };
}
