import { describe, expect, it } from "@jest/globals";
import { View } from "react-native";

import { ModalSafeArea } from "@/components/common/ModalSafeArea";
import { render, screen } from "@/test/ui";

describe("ModalSafeArea", () => {
    it("pads modal content by the insets it measures itself", async () => {
        // the provider reads CSS env(safe-area-inset-*), which jsdom does not have
        await render(
            <ModalSafeArea>
                <View testID="content" />
            </ModalSafeArea>
        );
        const { style } = screen.getByTestId("content").parentElement!;
        expect({ top: style.paddingTop, bottom: style.paddingBottom }).toEqual({
            top: "",
            bottom: "",
        });
    });
});
