import { beforeEach, describe, expect, it } from "@jest/globals";
import { Platform, Text } from "react-native";

import { PageTitle } from "@/components/common/PageTitle";
import { setBreakpoint } from "@/test/breakpointMock";
import { render, screen } from "@/test/ui";

describe("PageTitle", () => {
    beforeEach(() => {
        setBreakpoint(402);
    });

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

    it("shows the title as the page's heading on a window 960pt wide or more", async () => {
        setBreakpoint(1024);
        await render(<PageTitle title="Security" testID="page-title" />);
        const heading = screen.getByText("Security");
        expect(heading.props.accessibilityRole).toBe("header");
        expect(heading.props["aria-level"]).toBe(1);
    });

    it("alwaysInBarOnIOS: iOS leaves the title to the bar on a wide window too; Android keeps it on the page", async () => {
        setBreakpoint(1024);
        await render(
            <PageTitle title="Security" testID="page-title" alwaysInBarOnIOS />
        );
        if (Platform.OS === "ios") {
            expect(screen.queryByTestId("page-title")).toBeNull();
        } else {
            expect(screen.getByText("Security")).toBeTruthy();
        }
    });
});
