// expo-router's own conversion of a native stack's options into the native header's props, as its stacks use it; not
// part of its public API (Expo upgrades: check it is still there, with the same arguments)
import { useHeaderConfigProps } from "expo-router/build/react-navigation/native-stack/views/useHeaderConfigProps";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenStack, ScreenStackItem } from "react-native-screens";

import { useThemeColors } from "@/hooks/useTheme";

import { DevBanner } from "./DevBanner";
import { useScreenStatusBarStyle } from "./screenStatusBarStyle";
import { useNativeStackOptions } from "./useNativeStackOptions";

/** The one route of the stack: no title, so its name shows nowhere. */
const ROUTE = { key: "overApp", name: "overApp" } as const;

/**
 * Renders a screen over the app (the intro, the lock screen, Update required), outside every stack: the environment
 * banner, then a stack of its one page, so it gets the same navigation bar as the app's pages (`useNativeStackOptions`).
 * The bar's logo isn't a link and its settings menu leaves out the app's pages, as they're behind this screen
 * (`overApp`). The bar runs to the screen's sides and the content keeps inside the side insets. The screen covers the
 * status bar's inset itself, padded from `useSafeAreaInsets` rather than with `SafeAreaView`s: those pad a layout pass
 * late, and the stack shrinking under an Android screen after its first layout sometimes leaves the screen at the old
 * height, its bottom (the intro's Skip) under the navigation bar.
 */
export function OverAppScreen({ children }: { children: React.ReactNode }) {
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const statusBarStyle = useScreenStatusBarStyle();
    const options = useNativeStackOptions({ overApp: true })({ route: ROUTE });
    const headerConfig = useHeaderConfigProps({
        ...options,
        route: ROUTE,
        // as the app's stacks have it (`NativeStackView`); Android's bar leaves it to this screen
        // (`disableTopInsetApplication`), as it leaves it to the shell
        headerTopInsetEnabled: insets.top !== 0,
        headerHeight: 0,
        headerBack: undefined,
    });
    const sides = { paddingLeft: insets.left, paddingRight: insets.right };
    return (
        <View
            testID="overAppScreen"
            className="flex-1 bg-background"
            style={{ paddingTop: insets.top }}
        >
            <View style={sides}>
                <DevBanner />
            </View>
            <ScreenStack
                style={{ flex: 1 }}
                nativeContainerStyle={{ backgroundColor: colors.background }}
            >
                <ScreenStackItem
                    screenId={ROUTE.key}
                    activityState={2}
                    style={StyleSheet.absoluteFill}
                    stackPresentation="push"
                    stackAnimation="none"
                    gestureEnabled={false}
                    // iOS: this screen is the one asked for the status bar while it shows (`useScreenStatusBarStyle`)
                    statusBarStyle={statusBarStyle}
                    headerConfig={headerConfig}
                    contentStyle={{ backgroundColor: colors.background }}
                >
                    <View style={[{ flex: 1 }, sides]}>{children}</View>
                </ScreenStackItem>
            </ScreenStack>
        </View>
    );
}
