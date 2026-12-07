import { useRouter } from "expo-router";

import { Path } from "@/constants/path";
import { Action, Destination, InternalUrl, Text } from "@/constants/tracking";
import { services } from "@/services/container";
import { useAuthStore } from "@/stores/auth.store";

/**
 * The Health Gateway logo's link in the web header (HeaderComponent.vue's router-link). Signed in → Home (the route
 * guard redirects non-registered states to the right page); signed out → landing. Avoids the web client's gap where a
 * signed-in user who is not yet in the "registered" state (profile still loading, pending deletion) was sent to the
 * marketing page.
 */
export function useLogoLink() {
    const router = useRouter();
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const destination = isAuthenticated ? Path.Home : Path.Root;

    /** Browser history, like the web client's link. */
    function follow() {
        services.tracking.trackEvent({
            action: Action.InternalLink,
            text: Text.HealthGatewayLogo,
            destination: Destination.Home,
            url: InternalUrl.Home,
        });
        router.push(destination);
    }

    return { destination, follow };
}
