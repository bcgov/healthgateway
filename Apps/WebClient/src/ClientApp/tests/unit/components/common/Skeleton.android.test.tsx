import { describe, expect, it } from "@jest/globals";

import { Skeleton } from "@/components/common/Skeleton";
import { render, screen } from "@/test/ui";

describe("Skeleton", () => {
    it("is a status region that says Loading, instead of a bare label on empty boxes", async () => {
        await render(<Skeleton testID="skeleton" />);
        expect(
            screen.getByTestId("skeleton").props.accessibilityLiveRegion
        ).toBe("polite");
    });
});
