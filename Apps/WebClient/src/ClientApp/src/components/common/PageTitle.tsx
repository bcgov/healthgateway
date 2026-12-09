import { Platform, View } from "react-native";

import { useBreakpoint } from "@/hooks/useBreakpoint";
import { usePageTitle } from "@/hooks/usePageTitle";

import { AppText } from "./AppText";

/**
 * Renders the page's title row (PageTitleComponent.vue): the `h1#subject` title, with optional controls before and after
 * it. Native windows under 960pt wide (`titleInHeader`) show the title in the navigation bar instead, so the row holds
 * only the controls, and renders nothing without them. iOS: `alwaysInBarOnIOS` pages show it in the bar at every width.
 */
export function PageTitle({
    title,
    append,
    prepend,
    testID,
    alwaysInBarOnIOS = false,
}: {
    title: string;
    append?: React.ReactNode;
    /** #prepend slot (the dependent timeline's back button) */
    prepend?: React.ReactNode;
    testID?: string;
    /**
     * iOS: the navigation bar shows the title at every window width, not only under 960pt, so the page leaves it off
     * (Security and Terms of Service: the Settings stack's `titleAlwaysInBar`).
     */
    alwaysInBarOnIOS?: boolean;
}) {
    const breakpoint = useBreakpoint();
    const { isMobile } = breakpoint;
    const titleInHeader =
        breakpoint.titleInHeader || (alwaysInBarOnIOS && Platform.OS === "ios");
    usePageTitle(title);
    if (titleInHeader && !prepend && !append) {
        return null;
    }
    return (
        <View
            nativeID="pageTitle"
            testID={testID}
            className="mb-4 flex-row items-center"
        >
            {prepend ? <View className="mr-2">{prepend}</View> : null}
            {titleInHeader ? (
                // keeps the append control on the right, where the title pushed it
                <View className="flex-1" />
            ) : (
                <AppText
                    nativeID="subject"
                    variant="h1"
                    accessibilityRole="header"
                    aria-level={1}
                    className={`flex-1 ${isMobile ? "text-headline-small" : "text-headline-large"}`}
                >
                    {title}
                </AppText>
            )}
            {append ? <View className="ml-2">{append}</View> : null}
        </View>
    );
}
