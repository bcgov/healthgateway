import { describe, expect, it } from "@jest/globals";

import { AppText } from "@/components/common/AppText";
import { ExternalLink, NewTabHint } from "@/components/common/ExternalLink";
import { attrOf, render, screen } from "@/test/ui";

describe("ExternalLink", () => {
    it("a new-tab link is described by the hidden new-tab hint; a same-window link is not", async () => {
        await render(
            <>
                <NewTabHint />
                <AppText>
                    <ExternalLink href="https://example.test" testID="tab">
                        Support
                    </ExternalLink>
                    <ExternalLink
                        href="https://example.test"
                        sameWindow
                        testID="same"
                    >
                        Portal
                    </ExternalLink>
                </AppText>
            </>
        );
        const tab = screen.getByTestId("tab");
        // the visible text stays the whole link text; the hint is a description
        expect(tab.textContent).toBe("Support");
        const hint = document.getElementById(attrOf(tab, "aria-describedby")!);
        expect(hint?.textContent).toBe("opens in a new tab");
        expect(
            attrOf(screen.getByTestId("same"), "aria-describedby")
        ).toBeUndefined();
    });
});
