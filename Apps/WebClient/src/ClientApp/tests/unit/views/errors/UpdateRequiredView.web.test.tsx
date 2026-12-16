import { describe, expect, it } from "@jest/globals";

import { render, screen } from "@/test/ui";
import { UpdateRequiredView } from "@/views/errors/UpdateRequiredView";

describe("UpdateRequiredView", () => {
    it("no store to send the user to", async () => {
        await render(<UpdateRequiredView />);
        expect(screen.queryByTestId("updateRequiredButton")).toBeNull();
    });
});
