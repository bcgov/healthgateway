import { Platform } from "react-native";

import { useColorScheme } from "@/hooks/useTheme";

/**
 * Returns the status bar style for the outermost native screens (the root stack's, `OverAppScreen`'s), from the in-app
 * appearance. iOS asks only that screen, not the root `StatusBar` nor the tabs' stacks (react-native-screens stops at
 * the tab bar controller). Left unset it answers "auto" from UIKit's current trait collection, which flips between the
 * app's appearance and the device's when iOS asks (launch, tab switches, the account menu), inverting the time and signal.
 * @returns "dark" in light mode and "light" in dark mode on iOS; undefined on Android, where the root `StatusBar` sets it.
 */
export function useScreenStatusBarStyle(): "light" | "dark" | undefined {
    const scheme = useColorScheme();
    if (Platform.OS !== "ios") {
        return undefined;
    }
    return scheme === "dark" ? "light" : "dark";
}
