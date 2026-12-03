import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { AppText } from "@/components/common/AppText";
import { LiveRegion } from "@/components/common/LiveRegion";
import { render, screen } from "@/test/ui";

describe("LiveRegion", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("a polite or assertive live region, which TalkBack reads without an announcement", async () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        await render(
            <LiveRegion testID="r">
                <AppText>Saved</AppText>
            </LiveRegion>
        );
        expect(screen.getByTestId("r").props.accessibilityLiveRegion).toBe(
            "polite"
        );
        await render(
            <LiveRegion
                politeness="assertive"
                testID="r"
                announce="Connection lost"
            >
                <AppText>Offline</AppText>
            </LiveRegion>
        );
        expect(screen.getByTestId("r").props.accessibilityLiveRegion).toBe(
            "assertive"
        );
        expect(say).not.toHaveBeenCalled();
    });
});
