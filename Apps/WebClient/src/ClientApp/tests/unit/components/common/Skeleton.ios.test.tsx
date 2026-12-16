import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { Skeleton } from "@/components/common/Skeleton";
import { render } from "@/test/ui";

describe("Skeleton", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("is a status region that says Loading, instead of a bare label on empty boxes", async () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        await render(<Skeleton testID="skeleton" />);
        expect(say).toHaveBeenCalledWith("Loading");
    });
});
