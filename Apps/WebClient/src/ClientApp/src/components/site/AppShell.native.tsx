import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCommunicationRetrieval } from "@/hooks/useCommunication";

import { DevBanner } from "./DevBanner";
import { HeaderMenuDialogs } from "./HeaderMenuDialogs";
import { notifyIdleActivity } from "./idleActivity";
import { IdleTimeout } from "./IdleTimeout";
import { usePageChrome } from "./pageChrome";
import { SessionBanner } from "./SessionBanner";

/**
 * Renders the environment and session banners above the routes. Each stack draws its own navigation bar below them
 * (`useNativeStackOptions`), and the platform tab bar replaces the web client's drawer (`app/(tabs)/_layout.tsx`), so
 * there's no app bar, sidebar or hamburger here. Each page scrolls itself (`PageScroll`) so the tab bar can react to it.
 * The routes run to the screen's sides, as the tab bar only moves into iPhone Duo's vertical rail if its controller
 * reaches that edge: the shell pads its own banners, and `PageScroll` pads each page's content.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
    const { hideChrome } = usePageChrome();
    // once for the whole app: every tab's page has its own banner, all reading what this fetched
    useCommunicationRetrieval();

    const insets = useSafeAreaInsets();
    const sides = { paddingLeft: insets.left, paddingRight: insets.right };

    return (
        // Padded from the insets rather than with `SafeAreaView`s, which pad a layout pass late: the stacks shrinking
        // under an Android screen after its first layout sometimes leave the screen at the old height (`OverAppScreen`)
        <View
            className="flex-1 bg-background"
            style={{ paddingTop: insets.top }}
            // every touch anywhere counts as activity for the idle timeout (document events on web)
            onTouchStart={notifyIdleActivity}
        >
            <View style={sides}>
                <DevBanner />
            </View>
            {!hideChrome ? (
                <View style={sides}>
                    <SessionBanner />
                </View>
            ) : null}
            <View className="flex-1">{children}</View>
            <HeaderMenuDialogs />
            <IdleTimeout />
        </View>
    );
}
