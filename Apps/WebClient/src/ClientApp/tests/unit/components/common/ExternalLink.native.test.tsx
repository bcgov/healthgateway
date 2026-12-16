import { describe, expect, it } from "@jest/globals";

import { AppText } from "@/components/common/AppText";
import { ExternalLink, NewTabHint } from "@/components/common/ExternalLink";
import { render, screen } from "@/test/ui";

describe("ExternalLink", () => {
    it("has no new-tab hint: links open in the browser, not a tab", async () => {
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
        expect(screen.queryByText("opens in a new tab")).toBeNull();
    });
});
