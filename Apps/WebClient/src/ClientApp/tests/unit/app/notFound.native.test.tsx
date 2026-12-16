import { describe, expect, it, jest } from "@jest/globals";
import { renderRouter, screen } from "expo-router/testing-library";
import type { ReactNode } from "react";
import { Text } from "react-native";

import NotFound from "@/app/+not-found";

// The real router: the redirect depends on expo-router's matching, its sitemap and the +not-found parameters.
// Native only: expo-router's renderRouter renders with React Native Testing Library, which the web project's DOM
// renderer does not support. The Cypress email validation spec covers the web.
jest.unmock("expo-router");
// The page's scroll view animates; only the content matters here.
jest.mock("@/components/site/PageScroll", () => ({
    PageScroll: ({ children }: { children: ReactNode }) => children,
}));

const routes = {
    "(pages)/ValidateEmail/[inviteKey]": () => <Text>validate email</Text>,
    "(tabs)/dependents/[id]/timeline": () => <Text>dependent timeline</Text>,
    "(tabs)/(home)/home": () => <Text>home</Text>,
    "+not-found": NotFound,
};

describe("+not-found", () => {
    it("sends a link in other letter case on to its page, keeping the query", async () => {
        await renderRouter(routes, {
            initialUrl: "/validateEmail/8293c9f1?source=email",
        });

        expect(await screen.findByText("validate email")).toBeTruthy();
        expect(screen).toHavePathname("/ValidateEmail/8293c9f1");
        expect(screen).toHaveSearchParams({
            inviteKey: "8293c9f1",
            source: "email",
        });
    });

    it("keeps the case of dynamic segments", async () => {
        await renderRouter(routes, {
            initialUrl: "/Dependents/P6FFo433A/TIMELINE",
        });

        expect(await screen.findByText("dependent timeline")).toBeTruthy();
        expect(screen).toHavePathname("/dependents/P6FFo433A/timeline");
    });

    it("shows Page Not Found for a path that is no page", async () => {
        await renderRouter(routes, { initialUrl: "/nope" });

        expect(await screen.findByTestId("not-found")).toBeTruthy();
        expect(screen).toHavePathname("/nope");
    });
});
