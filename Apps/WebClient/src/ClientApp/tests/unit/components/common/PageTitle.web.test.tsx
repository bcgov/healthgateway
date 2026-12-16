import { describe, expect, it } from "@jest/globals";
import { Text } from "react-native";

import { PageTitle } from "@/components/common/PageTitle";
import { render, screen, textOf } from "@/test/ui";

describe("PageTitle (PageTitleComponent.vue port)", () => {
    it("shows the title with the test id `subject`, keeping the append slot", async () => {
        await render(<PageTitle title="Home" append={<Text>Add</Text>} />);
        expect(textOf(screen.getByTestId("subject"))).toBe("Home");
        expect(screen.getByText("Add")).toBeTruthy();
    });
});
