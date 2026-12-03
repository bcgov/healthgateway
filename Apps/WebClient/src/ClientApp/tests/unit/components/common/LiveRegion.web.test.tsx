import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { AppText } from "@/components/common/AppText";
import { LiveRegion } from "@/components/common/LiveRegion";
import { attrOf, render, screen } from "@/test/ui";

describe("LiveRegion", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("a polite status region or an assertive alert", async () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        await render(
            <LiveRegion testID="r">
                <AppText>Saved</AppText>
            </LiveRegion>
        );
        const region = screen.getByTestId("r");
        expect(attrOf(region, "role")).toBe("status");
        expect(attrOf(region, "aria-live")).toBe("polite");
        expect(attrOf(region, "aria-atomic")).toBe("true");
        expect(say).not.toHaveBeenCalled();
        await render(
            <LiveRegion
                politeness="assertive"
                testID="r"
                announce="Connection lost"
            >
                <AppText>Offline</AppText>
            </LiveRegion>
        );
        expect(attrOf(screen.getByTestId("r"), "role")).toBe("alert");
        expect(attrOf(screen.getByTestId("r"), "aria-live")).toBe("assertive");
    });
});
