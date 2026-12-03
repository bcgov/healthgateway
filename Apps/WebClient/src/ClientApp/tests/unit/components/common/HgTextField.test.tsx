import { describe, expect, it, jest } from "@jest/globals";
import { Text } from "react-native";

import { HgTextField } from "@/components/common/HgTextField";
import { changeText, containsInput, press, render, screen } from "@/test/ui";

describe("HgTextField", () => {
    it("labels the input and passes typed text up", async () => {
        const onChangeText = jest.fn();
        await render(
            <HgTextField
                label="Email Address"
                value=""
                onChangeText={onChangeText}
                testID="email"
            />
        );
        expect(screen.getByText("Email Address")).toBeTruthy();
        await changeText(
            screen.getByLabelText("Email Address"),
            "dr@example.test"
        );
        expect(onChangeText).toHaveBeenCalledWith("dr@example.test");
    });

    it("lists every error message", async () => {
        await render(
            <HgTextField
                value=""
                errorMessages={["Required", "Invalid"]}
                testID="f"
            />
        );
        expect(screen.getByText("Required")).toBeTruthy();
        expect(screen.getByText("Invalid")).toBeTruthy();
    });

    it("clearable: an x empties the editable field", async () => {
        const onChangeText = jest.fn();
        await render(
            <HgTextField
                label="Email Address"
                value="dr@example.test"
                onChangeText={onChangeText}
                clearable
                testID="email"
            />
        );
        await press(screen.getByLabelText("Clear Email Address"));
        expect(onChangeText).toHaveBeenCalledWith("");
    });

    it("no clear button when read-only or empty; append-inner content renders", async () => {
        await render(
            <HgTextField
                label="Cell Number"
                value="x"
                onChangeText={() => undefined}
                clearable
                editable={false}
                appendInner={<Text>spinner</Text>}
                testID="sms"
            />
        );
        expect(screen.queryByLabelText("Clear Cell Number")).toBeNull();
        expect(screen.getByText("spinner")).toBeTruthy();
    });

    it("web: the test id wraps the input (`[data-testid=x] input`); native: it is the input", async () => {
        await render(
            <HgTextField
                label="Email"
                value=""
                onChangeText={() => undefined}
                testID="email-input"
            />
        );
        expect(containsInput(screen.getByTestId("email-input"))).toBe(true);
    });

    it("names the input after the placeholder when there is no label", async () => {
        await render(
            <HgTextField
                value=""
                onChangeText={() => undefined}
                placeholder="Your email address"
                testID="f"
            />
        );
        expect(screen.getByLabelText("Your email address")).toBeTruthy();
    });
});
