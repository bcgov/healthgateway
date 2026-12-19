import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Dimensions, StyleSheet, Text } from "react-native";

import { HgTextField } from "@/components/common/HgTextField";
import { render, screen } from "@/test/ui";

// React Native's Jest setup reports a fontScale of 2 unless told otherwise
const scaleText = (fontScale: number) =>
    jest.spyOn(Dimensions, "get").mockReturnValue({
        width: 390,
        height: 844,
        scale: 3,
        fontScale,
    });

describe("HgTextField", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    // NativeWind classes compile away in the web tests (in the browser they reach the DOM); the native test renderer
    // keeps them
    it("wears its input's keyboard focus round the whole field box on web, its icon, × and slot included", async () => {
        await render(
            <HgTextField
                label="Search"
                value="flu"
                onChangeText={() => undefined}
                clearable
                prependInner={<Text testID="search-icon">S</Text>}
                appendInner={<Text testID="send">Send</Text>}
                testID="search"
            />
        );
        const input = screen.getByLabelText("Search");
        // global.css draws the ring round the host while its target has keyboard focus
        expect(String(input.props.className)).toMatch(
            /\bhg-field-focus-target\b/
        );
        let box = input.parent;
        while (
            box &&
            !/\bhg-field-focus-host\b/.test(String(box.props.className))
        ) {
            box = box.parent;
        }
        expect(box).toBeTruthy();
        for (const el of [
            screen.getByTestId("search-icon"),
            screen.getByTestId("send"),
            screen.getByLabelText("Clear Search"),
        ]) {
            let node = el.parent;
            while (node && node !== box) {
                node = node.parent;
            }
            expect(node).toBe(box);
        }
        // the × keeps its own ring
        expect(
            String(screen.getByLabelText("Clear Search").props.className)
        ).not.toMatch(/\bhg-field-focus-target\b/);
    });

    it("a multiline field starts from its content's height, so it grows wherever it is placed", async () => {
        await render(
            <HgTextField
                accessibilityLabel="Comment"
                value=""
                onChangeText={() => undefined}
                multiline
            />
        );
        const classes = String(
            screen.getByLabelText("Comment").props.className
        );
        expect(classes).toMatch(/\bgrow\b/);
        expect(classes).not.toMatch(/\bflex-1\b/);
    });

    it("maxLines caps a multiline field's height, its lines scaled with the text, then it scrolls inside", async () => {
        scaleText(1.5);
        await render(
            <HgTextField
                accessibilityLabel="Note"
                value=""
                onChangeText={() => undefined}
                multiline
                autoGrow
                maxLines={5}
            />
        );
        expect(
            (
                StyleSheet.flatten(
                    screen.getByLabelText("Note").props.style as never
                ) as { maxHeight?: number } | undefined
            )?.maxHeight
        ).toBe(204);
    });

    it("the hint follows the name, before any error messages", async () => {
        await render(
            <HgTextField
                label="Comment"
                value=""
                onChangeText={() => undefined}
                hint="Don't include personal information."
                errorMessages={["Required"]}
            />
        );
        expect(screen.getByLabelText("Comment").props.accessibilityHint).toBe(
            "Don't include personal information. Required"
        );
    });
});
