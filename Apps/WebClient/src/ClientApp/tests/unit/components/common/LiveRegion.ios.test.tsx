import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { AppText } from "@/components/common/AppText";
import { LiveRegion } from "@/components/common/LiveRegion";
import { render } from "@/test/ui";

describe("LiveRegion", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("says the text, or what it is told to, as iOS has no live regions", async () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        await render(
            <LiveRegion testID="r">
                <AppText>Saved</AppText>
            </LiveRegion>
        );
        expect(say).toHaveBeenCalledWith("Saved");
        await render(
            <LiveRegion
                politeness="assertive"
                testID="r"
                announce="Connection lost"
            >
                <AppText>Offline</AppText>
            </LiveRegion>
        );
        expect(say).toHaveBeenLastCalledWith("Connection lost");
    });
});
