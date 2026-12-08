import { describe, expect, it } from "@jest/globals";
import type { SitemapType } from "expo-router";

import {
    findCaseInsensitiveRoute,
    getRoutePatterns,
    type RoutePattern,
} from "@/navigation/caseInsensitiveRoute";

const node = (
    contextKey: string,
    children: SitemapType[] = [],
    flags: Partial<SitemapType> = {}
): SitemapType => ({
    contextKey,
    filename: contextKey,
    href: "/",
    isInternal: false,
    isGenerated: false,
    children,
    ...flags,
});

describe("getRoutePatterns", () => {
    it("lists each page's URL segments without groups, index or layouts", () => {
        const sitemap = node("expo-router/build/views/Navigator.js", [
            node("./_layout.tsx", [
                node("./(pages)/index.tsx"),
                node("./(pages)/ValidateEmail/[inviteKey].tsx"),
                node("./(tabs)/_layout.tsx", [
                    node("./(tabs)/dependents/[id]/index.tsx"),
                    node("./(tabs)/(home)/otherRecordSources.tsx"),
                ]),
                node("./loginProviders.js"),
            ]),
        ]);

        expect(getRoutePatterns(sitemap)).toEqual([
            [],
            ["ValidateEmail", "[inviteKey]"],
            ["dependents", "[id]"],
            ["otherRecordSources"],
            ["loginProviders"],
        ]);
    });

    it("leaves out +not-found, catch-alls and expo-router's own routes", () => {
        const sitemap = node("./_layout.tsx", [
            node("./+not-found.tsx"),
            node("./docs/[...rest].tsx"),
            node("expo-router/build/views/Sitemap.js", [], {
                isGenerated: true,
            }),
            node("./_sitemap.tsx", [], { isInternal: true }),
            node("./home.tsx"),
        ]);

        expect(getRoutePatterns(sitemap)).toEqual([["home"]]);
    });

    it("is empty before the router has its routes", () => {
        expect(getRoutePatterns(null)).toEqual([]);
    });
});

describe("findCaseInsensitiveRoute", () => {
    const patterns: RoutePattern[] = [
        [],
        ["home"],
        ["ValidateEmail", "[inviteKey]"],
        ["dependents", "[id]"],
        ["dependents", "[id]", "timeline"],
        ["timeline"],
        ["timeline", "entry"],
        ["timeline", "[id]"],
    ];

    it("finds the page a link named in other letter case", () => {
        expect(
            findCaseInsensitiveRoute(
                "/validateEmail/8293c9f1-77ed-46aa-9843-7767df93264f",
                patterns
            )
        ).toBe("/ValidateEmail/8293c9f1-77ed-46aa-9843-7767df93264f");
        expect(findCaseInsensitiveRoute("/HOME", patterns)).toBe("/home");
    });

    it("keeps dynamic segments exactly as given", () => {
        expect(
            findCaseInsensitiveRoute("/Dependents/P6FFo433A/Timeline", patterns)
        ).toBe("/dependents/P6FFo433A/timeline");
    });

    it("ignores a trailing slash", () => {
        expect(findCaseInsensitiveRoute("/Home/", patterns)).toBe("/home");
    });

    it("prefers the route with more fixed segments", () => {
        expect(findCaseInsensitiveRoute("/Timeline/Entry", patterns)).toBe(
            "/timeline/entry"
        );
        expect(findCaseInsensitiveRoute("/Timeline/abc", patterns)).toBe(
            "/timeline/abc"
        );
    });

    it("gives nothing when two routes match equally", () => {
        expect(
            findCaseInsensitiveRoute("/a/B", [
                ["a", "[x]"],
                ["[y]", "b"],
            ])
        ).toBeUndefined();
    });

    it("gives nothing for a path that is no page", () => {
        expect(findCaseInsensitiveRoute("/nope", patterns)).toBeUndefined();
        expect(
            findCaseInsensitiveRoute("/validateEmail", patterns)
        ).toBeUndefined();
        expect(
            findCaseInsensitiveRoute("/validateEmail/a/b", patterns)
        ).toBeUndefined();
    });

    it("gives nothing for a route's exact spelling, so it never redirects to itself", () => {
        expect(findCaseInsensitiveRoute("/home", patterns)).toBeUndefined();
        expect(findCaseInsensitiveRoute("/", patterns)).toBeUndefined();
    });
});
