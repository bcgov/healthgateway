import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { HgAlert } from "@/components/common/HgAlert";
import { render } from "@/test/ui";

describe("HgAlert", () => {
    describe("live", () => {
        afterEach(() => {
            jest.restoreAllMocks();
        });

        it("live: a status region for the result of an action, an alert for an error", async () => {
            const say = jest
                .spyOn(AccessibilityInfo, "announceForAccessibility")
                .mockImplementation(() => undefined);
            await render(
                <HgAlert
                    type="success"
                    live="polite"
                    title="Updated"
                    text="Your email was saved"
                    testID="a"
                />
            );
            expect(say).toHaveBeenCalledWith("Updated. Your email was saved");
            await render(
                <HgAlert
                    type="error"
                    live="assertive"
                    text="Failed"
                    testID="a"
                />
            );
            expect(say).toHaveBeenLastCalledWith("Failed");
        });
    });
});
