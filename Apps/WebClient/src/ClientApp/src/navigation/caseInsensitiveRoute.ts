import type { SitemapType } from "expo-router";

/** A route's URL segments; a dynamic segment is kept as `[name]`. */
export type RoutePattern = string[];

const isDynamic = (segment: string) => /^\[[^\]]+\]$/.test(segment);
const isGroup = (segment: string) => /^\([^)]+\)$/.test(segment);

/**
 * The URL patterns of the app's pages, from expo-router's sitemap. Layouts, expo-router's own routes, `+` routes (such
 * as `+not-found`) and catch-all routes are left out: none of them is a page a link should be sent to.
 */
export function getRoutePatterns(sitemap: SitemapType | null): RoutePattern[] {
    const patterns: RoutePattern[] = [];
    const visit = (node: SitemapType) => {
        if (node.children.length > 0) {
            node.children.forEach(visit);
            return;
        }
        if (node.isGenerated || node.isInternal) {
            return;
        }
        const segments = node.contextKey
            .replace(/^\.\//, "")
            .replace(/\.[jt]sx?$/, "")
            .split("/")
            .filter((s) => !isGroup(s));
        if (segments.some((s) => s.startsWith("+") || s.startsWith("[..."))) {
            return;
        }
        if (segments.at(-1) === "index") {
            segments.pop();
        }
        patterns.push(segments);
    };
    if (sitemap) {
        visit(sitemap);
    }
    return patterns;
}

/**
 * The path of the page a link meant when it differs from that page's route only in the case of its fixed segments,
 * e.g. `/validateEmail/{key}` for `/ValidateEmail/{key}`. Dynamic segments are kept exactly as given, since values such
 * as an HDID are case-sensitive. When several routes match, the one with the most fixed segments wins; if that is still
 * a tie, or nothing matches, or the path is already a route's exact spelling, the result is undefined.
 */
export function findCaseInsensitiveRoute(
    pathname: string,
    patterns: RoutePattern[]
): string | undefined {
    const segments = pathname.split("/").filter(Boolean);
    let best: { path: string; fixed: number } | undefined;
    let tied = false;
    for (const pattern of patterns) {
        if (pattern.length !== segments.length) {
            continue;
        }
        const matches = pattern.every(
            (p, i) =>
                isDynamic(p) || p.toLowerCase() === segments[i].toLowerCase()
        );
        if (!matches) {
            continue;
        }
        const path =
            "/" +
            pattern.map((p, i) => (isDynamic(p) ? segments[i] : p)).join("/");
        const fixed = pattern.filter((p) => !isDynamic(p)).length;
        if (!best || fixed > best.fixed) {
            best = { path, fixed };
            tied = false;
        } else if (fixed === best.fixed && path !== best.path) {
            tied = true;
        }
    }
    if (!best || tied || best.path === "/" + segments.join("/")) {
        return undefined;
    }
    return best.path;
}
