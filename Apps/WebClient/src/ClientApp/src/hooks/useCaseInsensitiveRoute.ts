import {
    type Href,
    useLocalSearchParams,
    usePathname,
    useSitemap,
} from "expo-router";
import { useMemo } from "react";

import {
    findCaseInsensitiveRoute,
    getRoutePatterns,
} from "@/navigation/caseInsensitiveRoute";

/** The catch-all parameter expo-router gives the `+not-found` route; not part of the link. */
const NotFoundParam = "not-found";

/**
 * For the `+not-found` route: where to send a link that named a page in different letter case, e.g. a
 * `/validateEmail/{key}` for `/ValidateEmail/{key}`. Expo Router matches routes case-sensitively, which the Vue
 * client's router did not. The query string and hash are kept. Undefined when the path matches no page.
 */
export function useCaseInsensitiveRoute(): Href | undefined {
    const pathname = usePathname();
    const sitemap = useSitemap();
    const { [NotFoundParam]: _notFound, ...params } = useLocalSearchParams();
    const patterns = useMemo(() => getRoutePatterns(sitemap), [sitemap]);
    const target = findCaseInsensitiveRoute(pathname, patterns);
    return target === undefined
        ? undefined
        : ({ pathname: target, params } as Href);
}
