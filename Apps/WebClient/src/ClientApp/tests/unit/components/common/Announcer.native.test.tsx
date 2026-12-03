import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { announce } from "@/components/common/announce";

describe("announce and Announcer", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("speaks through the platform", () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        announce("Page loaded");
        expect(say).toHaveBeenCalledWith("Page loaded");
    });
});
