import { describe, expect, it } from "@jest/globals";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ModalSafeArea } from "@/components/common/ModalSafeArea";
import { render, screen, type UiElement } from "@/test/ui";

// the padding the wrapper puts around the content element
function paddingAround(el: UiElement) {
    let node = el.parent;
    while (node && !(node.props as { style?: unknown }).style) {
        node = node.parent;
    }
    return StyleSheet.flatten((node?.props as { style?: never }).style) as {
        paddingTop?: number;
        paddingBottom?: number;
        paddingLeft?: number;
        paddingRight?: number;
    };
}

// an iPhone with a Dynamic Island in landscape, which has it on the left here
const landscape = {
    insets: { top: 0, right: 62, bottom: 21, left: 62 },
    frame: { x: 0, y: 0, width: 956, height: 440 },
};

describe("ModalSafeArea", () => {
    it("pads modal content by the insets it measures itself", async () => {
        // the test root reports a 47pt status bar and a 34pt home indicator
        await render(
            <ModalSafeArea>
                <View testID="content" />
            </ModalSafeArea>
        );
        const { paddingTop, paddingBottom } = paddingAround(
            screen.getByTestId("content")
        );
        expect({ top: paddingTop, bottom: paddingBottom }).toEqual({
            top: 47,
            bottom: 34,
        });
    });

    it("keeps full-screen content clear of the camera in landscape", async () => {
        await render(
            <SafeAreaProvider initialMetrics={landscape}>
                <ModalSafeArea>
                    <View testID="content" />
                </ModalSafeArea>
            </SafeAreaProvider>
        );
        const { paddingLeft, paddingRight } = paddingAround(
            screen.getByTestId("content")
        );
        expect({ left: paddingLeft, right: paddingRight }).toEqual({
            left: 62,
            right: 62,
        });
    });

    it("pads a right-docked panel on its right only", async () => {
        await render(
            <SafeAreaProvider initialMetrics={landscape}>
                <ModalSafeArea sides="right">
                    <View testID="content" />
                </ModalSafeArea>
            </SafeAreaProvider>
        );
        const { paddingLeft, paddingRight } = paddingAround(
            screen.getByTestId("content")
        );
        expect({ left: paddingLeft, right: paddingRight }).toEqual({
            left: 0,
            right: 62,
        });
    });
});
