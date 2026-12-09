import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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

    return (
        <SafeAreaView
            className="flex-1 bg-background"
            edges={["top"]}
            // every touch anywhere counts as activity for the idle timeout (document events on web)
            onTouchStart={notifyIdleActivity}
        >
            <SafeAreaView edges={["left", "right"]}>
                <DevBanner />
            </SafeAreaView>
            {!hideChrome ? (
                <SafeAreaView edges={["left", "right"]}>
                    <SessionBanner />
                </SafeAreaView>
            ) : null}
            <View className="flex-1">{children}</View>
            <HeaderMenuDialogs />
            <IdleTimeout />
        </SafeAreaView>
    );
}
