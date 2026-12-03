import { describe, expect, it } from "@jest/globals";

import { Skeleton } from "@/components/common/Skeleton";
import { attrOf, render, screen } from "@/test/ui";

describe("Skeleton", () => {
    it("is a status region that says Loading, instead of a bare label on empty boxes", async () => {
        await render(<Skeleton testID="skeleton" />);
        const region = screen.getByTestId("skeleton");
        expect(attrOf(region, "role")).toBe("status");
        expect(region.querySelector("[aria-busy='true']")).not.toBeNull();
    });
});
