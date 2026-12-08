import { describe, expect, it } from "@jest/globals";
import { Platform, Text } from "react-native";

import { PageTitle } from "@/components/common/PageTitle";
import { render, screen, textOf } from "@/test/ui";

describe("PageTitle (PageTitleComponent.vue port)", () => {
    it("the title has the test id `subject`, with an append slot", async () => {
        await render(<PageTitle title="Home" append={<Text>Add</Text>} />);
        expect(textOf(screen.getByTestId("subject"))).toBe("Home");
        expect(screen.getByText("Add")).toBeTruthy();
    });

    it("a title the native navigation bar shows is left off the page on iOS and Android, kept on web", async () => {
        await render(<PageTitle title="Security" inNavigationBar />);
        if (Platform.OS === "web") {
            expect(textOf(screen.getByTestId("subject"))).toBe("Security");
        } else {
            expect(screen.queryByText("Security")).toBeNull();
        }
    });
});
