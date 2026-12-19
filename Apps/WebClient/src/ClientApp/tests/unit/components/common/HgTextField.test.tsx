import { describe, expect, it, jest } from "@jest/globals";
import { Text } from "react-native";

import { HgTextField } from "@/components/common/HgTextField";
import { changeText, isTextInput, press, render, screen } from "@/test/ui";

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

    it("shows the hint under the field, and keeps it with an error", async () => {
        await render(
            <HgTextField
                label="Comment"
                value=""
                onChangeText={() => undefined}
                hint="Don't include personal information."
                testID="f"
            />
        );
        expect(
            screen.getByText("Don't include personal information.")
        ).toBeTruthy();
        await render(
            <HgTextField
                label="Comment"
                value=""
                onChangeText={() => undefined}
                hint="Don't include personal information."
                errorMessages={["Required"]}
                testID="f"
            />
        );
        expect(
            screen.getByText("Don't include personal information.")
        ).toBeTruthy();
        expect(screen.getByText("Required")).toBeTruthy();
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

    it("the test id is on the input itself", async () => {
        await render(
            <HgTextField
                label="Email"
                value=""
                onChangeText={() => undefined}
                testID="email-input"
            />
        );
        expect(isTextInput(screen.getByTestId("email-input"))).toBe(true);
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
