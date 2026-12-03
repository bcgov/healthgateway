// loads fonts.web.css: woff2 faces with font-display: swap, so nothing waits for them
import "@/fonts";

import { View } from "react-native";

import { useColorScheme, useWebThemeRoot } from "@/hooks/useTheme";

import { RootLayoutShell } from "./RootLayout.shared";

/** Web root layout: the app, after a plain page while the configuration loads (a few hundred ms, no splash flash). */
export default function RootLayout() {
    useWebThemeRoot(useColorScheme());

    return (
        <RootLayoutShell
            fontsLoaded
            splash={<View className="flex-1 bg-background" />}
        />
    );
}
