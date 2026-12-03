import { describe, expect, it, jest } from "@jest/globals";
import { Platform } from "react-native";

import { AppText } from "@/components/common/AppText";
import { ExternalLink } from "@/components/common/ExternalLink";
import { attrOf, press, render, screen } from "@/test/ui";
import { openExternal } from "@/utils/openExternal";

jest.mock("@/utils/openExternal", () => ({
    openExternal: jest.fn(async () => undefined),
}));

describe("ExternalLink", () => {
    it("flows inside a sentence; web renders a new-tab anchor, native opens the browser", async () => {
        const onPress = jest.fn();
        await render(
            <AppText>
                Visit{" "}
                <ExternalLink href="https://example.test" onPress={onPress}>
                    this page
                </ExternalLink>
                .
            </AppText>
        );
        const link = screen.getByText("this page");
        if (Platform.OS === "web") {
            expect(attrOf(link, "href")).toBe("https://example.test");
            expect(attrOf(link, "target")).toBe("_blank");
        }
        await press(link);
        expect(onPress).toHaveBeenCalled();
        if (Platform.OS === "web") {
            expect(openExternal).not.toHaveBeenCalled();
        } else {
            expect(openExternal).toHaveBeenCalledWith("https://example.test");
        }
    });
});
