import { describe, expect, it } from "@jest/globals";
import { Text } from "react-native";

import { PageTitle } from "@/components/common/PageTitle";
import { render, screen } from "@/test/ui";

describe("PageTitle", () => {
    it("leaves the title to the navigation bar, keeping the prepend and append slots", async () => {
        await render(
            <PageTitle
                title="Home"
                prepend={<Text>Back</Text>}
                append={<Text>Add</Text>}
            />
        );
        expect(screen.queryByText("Home")).toBeNull();
        expect(screen.getByText("Back")).toBeTruthy();
        expect(screen.getByText("Add")).toBeTruthy();
    });

    it("renders nothing without a prepend or append", async () => {
        await render(<PageTitle title="Security" testID="page-title" />);
        expect(screen.queryByTestId("page-title")).toBeNull();
    });
});
