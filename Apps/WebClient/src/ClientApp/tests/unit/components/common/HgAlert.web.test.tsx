import { describe, expect, it } from "@jest/globals";

import { HgAlert } from "@/components/common/HgAlert";
import { attrOf, render, screen } from "@/test/ui";

describe("HgAlert", () => {
    describe("live", () => {
        it("live: a status region for the result of an action, an alert for an error", async () => {
            await render(
                <HgAlert
                    type="success"
                    live="polite"
                    title="Updated"
                    text="Your email was saved"
                    testID="a"
                />
            );
            expect(attrOf(screen.getByTestId("a"), "role")).toBe("status");
            expect(attrOf(screen.getByTestId("a"), "aria-live")).toBe("polite");
            await render(
                <HgAlert
                    type="error"
                    live="assertive"
                    text="Failed"
                    testID="a"
                />
            );
            expect(attrOf(screen.getByTestId("a"), "role")).toBe("alert");
        });
    });
});
