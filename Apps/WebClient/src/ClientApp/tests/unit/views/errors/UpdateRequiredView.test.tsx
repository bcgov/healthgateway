import { describe, expect, it, jest } from "@jest/globals";

import { render, screen } from "@/test/ui";
import { UpdateRequiredView } from "@/views/errors/UpdateRequiredView";

jest.mock("expo-secure-store", () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

describe("UpdateRequiredView", () => {
    it("says an update must be installed, with no way past it", async () => {
        await render(<UpdateRequiredView />);
        expect(screen.getByText("Update required")).toBeTruthy();
        expect(
            screen.getByText(
                "A new version of Health Gateway is available and must be installed to continue."
            )
        ).toBeTruthy();
        expect(screen.queryByLabelText("Close")).toBeNull();
    });
});
