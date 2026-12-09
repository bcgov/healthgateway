import type {
    NativeStackHeaderItem,
    NativeStackHeaderItemMenuAction,
    NativeStackHeaderItemMenuSubmenu,
    NativeStackNavigationOptions,
} from "expo-router/native-stack";
import { SymbolView } from "expo-symbols";
import { Pressable, Text } from "react-native";

import { useThemeColors } from "@/hooks/useTheme";
import {
    type HeaderMenuAction,
    type HeaderMenuEntry,
    type HeaderMenuGlyph,
    nonEmptySections,
} from "@/navigation/headerMenu";
import { DEFAULT_BACK_TITLE, type OuterBack } from "@/navigation/stackBack";
import { useAppLockStore } from "@/stores/appLock.store";
import { selectUpdateRequired, useConfigStore } from "@/stores/config.store";
import { fonts } from "@/theme";

import { HeaderLogo, StaticHeaderLogo } from "./HeaderLogo";
import { sfSymbols } from "./headerMenuSymbols";
import { useHeaderMenu, useSettingsMenu } from "./useHeaderMenu";

const icon = (name?: HeaderMenuGlyph) =>
    name ? { type: "sfSymbol" as const, name: sfSymbols[name] } : undefined;

function toAction(entry: HeaderMenuAction): NativeStackHeaderItemMenuAction {
    return {
        type: "action",
        label: entry.label,
        description: entry.subtitle,
        icon: icon(entry.glyph),
        state: entry.checked ? "on" : "off",
        disabled: entry.disabled,
        destructive: entry.destructive,
        onPress: entry.onPress ?? (() => undefined),
    };
}

function toMenuItem(
    entry: HeaderMenuEntry
): NativeStackHeaderItemMenuAction | NativeStackHeaderItemMenuSubmenu {
    if (entry.type === "action") {
        return toAction(entry);
    }
    // one choice at a time: UIKit shows the chosen one under the submenu's name
    return {
        type: "submenu",
        label: entry.label,
        icon: icon(entry.glyph),
        multiselectable: false,
        items: entry.items.map(toAction),
    };
}

/** The system back button's text size (17pt) and its chevron's. */
const BACK_TEXT_SIZE = 17;
const BACK_CHEVRON_SIZE = 20;

/**
 * The back button the bar draws for `outerBack` (UIKit draws none: the page is first in its own stack): the chevron and
 * the name of the page it returns to, as the system back button shows them, in the bar's shared glass on iOS 26. A bar
 * button item cannot show both an image and a title, so it is a custom item.
 */
function OuterBackButton({ label, goBack }: OuterBack) {
    const colors = useThemeColors();
    return (
        <Pressable
            testID="headerBackBtn"
            accessibilityRole="button"
            accessibilityLabel={
                label === DEFAULT_BACK_TITLE ? label : `Back to ${label}`
            }
            onPress={goBack}
            hitSlop={8}
            style={{
                height: 44,
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 4,
            }}
        >
            <SymbolView
                name="chevron.backward"
                size={BACK_CHEVRON_SIZE}
                weight="semibold"
                tintColor={colors.primary}
            />
            <Text
                numberOfLines={1}
                style={{
                    fontFamily: fonts.regular,
                    fontSize: BACK_TEXT_SIZE,
                    color: colors.primary,
                }}
            >
                {label}
            </Text>
        </Pressable>
    );
}

/**
 * The options that put `OuterBackButton` on a page's bar. One function for the app's life: `SettingsPage` sets them from
 * an effect that runs again when it changes, and setting them renders it again.
 */
function outerBackOptions(target: OuterBack): NativeStackNavigationOptions {
    return {
        unstable_headerLeftItems: () => [
            { type: "custom", element: <OuterBackButton {...target} /> },
        ],
    };
}

/**
 * Returns the navigation bar's own items. The logo sits on the bar without the shared Liquid Glass background (iOS 26).
 * The bell, the page's Refresh (when it has pull to refresh) and the account or settings menu share one glass capsule,
 * the menu being a UIMenu with its sections as inline groups and Dark Mode and Support as submenus. The menu's button is
 * a gear whether signed in or out; only web shows the user's initials.
 * @param options.overApp Whether the bar is on a screen that covers the app (`OverAppScreen`), where the logo isn't a
 * link, the settings menu leaves out the app's pages behind it (`useSettingsMenu`), and there's no bell or Refresh.
 * @returns The bar options for the logo, the menu and its neighbours, and a builder for a drawn back button.
 */
export function useNativeHeaderItems({
    overApp = false,
}: { overApp?: boolean } = {}): {
    logo: NativeStackNavigationOptions;
    menu: NativeStackNavigationOptions;
    back: (target: OuterBack) => NativeStackNavigationOptions;
} {
    const colors = useThemeColors();
    const bar = useHeaderMenu();
    const overAppMenu = useSettingsMenu({ overApp: true });
    const { menu, bell, refresh } = overApp ? { menu: overAppMenu } : bar;
    // UIMenu is UIKit's, above every React Native view: the lock screen (it can lock in the foreground, after the idle
    // timeout) and the update dialog would not cover an open menu. While either covers the app, the bar's actions go,
    // and the menu presented from them with them, as `AppModal` hides its dialogs (Android: the same). The bar over the
    // app keeps them: it is on the screen that covers the app.
    const locked = useAppLockStore((s) => s.locked);
    const updateRequired = useConfigStore(selectUpdateRequired);
    const covered = !overApp && (locked || updateRequired);

    const items: NativeStackHeaderItem[] = [];
    if (bell) {
        items.push({
            type: "button",
            label: "Notifications",
            icon: icon("bell"),
            tintColor: colors["bc-grey"],
            accessibilityLabel: bell.accessibilityLabel,
            badge: bell.count > 0 ? { value: bell.count } : undefined,
            onPress: bell.onPress,
        });
    }
    if (refresh) {
        items.push({
            type: "button",
            label: "Refresh",
            icon: icon("refresh"),
            tintColor: colors.primary,
            accessibilityLabel: "Refresh",
            disabled: refresh.disabled,
            onPress: refresh.onPress,
        });
    }
    items.push({
        type: "menu",
        // signed in or out, only its gear (owner, 2026-11-16: the initials are web's), named by its accessibility label
        label: menu.buttonLabel,
        labelStyle: { fontWeight: "700", color: colors.primary },
        icon: icon("settings"),
        // a lone icon is drawn as a circle: wider, the gear sits in a pill
        width: 64,
        tintColor: colors.primary,
        accessibilityLabel: menu.buttonLabel,
        menu: {
            title: menu.title,
            items: nonEmptySections(menu).map((section) => ({
                type: "submenu",
                label: "",
                inline: true,
                items: section.map(toMenuItem),
            })),
        },
    });

    return {
        back: outerBackOptions,
        logo: {
            unstable_headerLeftItems: () => [
                {
                    type: "custom",
                    element: overApp ? <StaticHeaderLogo /> : <HeaderLogo />,
                    hidesSharedBackground: true,
                },
            ],
        },
        menu: { unstable_headerRightItems: () => (covered ? [] : items) },
    };
}
