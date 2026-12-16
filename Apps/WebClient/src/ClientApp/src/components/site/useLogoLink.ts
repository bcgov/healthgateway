import { usePathname, useRouter } from "expo-router";
import { Platform } from "react-native";

import { Path } from "@/constants/path";
import { Action, Destination, InternalUrl, Text } from "@/constants/tracking";
import { services } from "@/services/container";
import { useAuthStore } from "@/stores/auth.store";

/**
 * Returns the Health Gateway logo's link (HeaderComponent.vue's router-link) for the web header and the native
 * navigation bars: Home signed in, where the route guard redirects other states to the right page, and the landing
 * page signed out. Unlike the web client, a signed-in user who isn't registered yet (profile still loading, pending
 * deletion) isn't sent to the marketing page.
 * @returns The link's destination, and a function that tracks the press and goes there.
 */
export function useLogoLink() {
    const router = useRouter();
    const pathname = usePathname();
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const destination = isAuthenticated ? Path.Home : Path.Root;

    function follow() {
        services.tracking.trackEvent({
            action: Action.InternalLink,
            text: Text.HealthGatewayLogo,
            destination: Destination.Home,
            url: InternalUrl.Home,
        });
        if (Platform.OS === "web") {
            router.push(destination);
        } else if (pathname !== destination) {
            // a replace: `dismissTo` did nothing on real devices from another tab, and a push would stack another copy
            // to swipe back to
            router.replace(destination);
        }
    }

    return { destination, follow };
}
