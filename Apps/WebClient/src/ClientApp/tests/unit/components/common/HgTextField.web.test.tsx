import { describe, expect, it } from "@jest/globals";

import { HgTextField } from "@/components/common/HgTextField";
import { expectNoAxeViolations } from "@/test/axe";
import { attrOf, render, screen } from "@/test/ui";

describe("HgTextField", () => {
    it("multiline numberOfLines is a minimum height (24px a line plus padding)", async () => {
        await render(
            <HgTextField
                accessibilityLabel="Note"
                value=""
                onChangeText={() => undefined}
                multiline
                numberOfLines={3}
            />
        );
        expect(screen.getByLabelText("Note").style.minHeight).toBe("96px");
    });

    it("maxLines leaves a multiline field growing", async () => {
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
        expect(screen.getByLabelText("Note").style.maxHeight).toBe("");
    });

    it("the error messages describe the invalid input, and nothing does while it is valid", async () => {
        await render(
            <HgTextField
                label="Email Address"
                value="nope"
                onChangeText={() => undefined}
                errorMessages={["Valid email is required"]}
                testID="f"
            />
        );
        const input = screen.getByLabelText("Email Address");
        expect(attrOf(input, "aria-invalid")).toBe("true");
        const describedBy = attrOf(input, "aria-describedby");
        expect(describedBy).toBeTruthy();
        const messages = document.getElementById(describedBy!);
        expect(messages?.textContent).toBe("Valid email is required");
        expect(messages?.getAttribute("role")).toBe("status");
        await expectNoAxeViolations(screen.getByTestId("f"));
        await render(
            <HgTextField
                label="Email Address"
                value="dr@example.test"
                onChangeText={() => undefined}
                testID="f"
            />
        );
        const valid = screen.getByLabelText("Email Address");
        expect(attrOf(valid, "aria-invalid")).toBeUndefined();
        expect(attrOf(valid, "aria-describedby")).toBeUndefined();
        await expectNoAxeViolations(screen.getByTestId("f"));
    });

    it("the counter describes the input too", async () => {
        await render(
            <HgTextField
                label="Title"
                value="abc"
                maxLength={100}
                counter
                onChangeText={() => undefined}
                testID="f"
            />
        );
        const input = screen.getByLabelText("Title");
        const counter = document.getElementById(
            attrOf(input, "aria-describedby")!
        );
        expect(counter?.textContent).toBe("3/100");
    });

    it("the hint describes the input, before any error messages", async () => {
        await render(
            <HgTextField
                label="Comment"
                value=""
                onChangeText={() => undefined}
                hint="Don't include personal information."
                errorMessages={["Required"]}
            />
        );
        const ids = attrOf(
            screen.getByLabelText("Comment"),
            "aria-describedby"
        )!.split(" ");
        expect(
            ids.map((id) => document.getElementById(id)?.textContent)
        ).toEqual(["Don't include personal information.", "Required"]);
    });

    it("autocomplete is off unless the caller says what the field collects", async () => {
        await render(
            <HgTextField
                label="Title"
                value=""
                onChangeText={() => undefined}
            />
        );
        expect(attrOf(screen.getByLabelText("Title"), "autocomplete")).toBe(
            "off"
        );
        await render(
            <HgTextField
                label="Email Address"
                value=""
                autoComplete="email"
                onChangeText={() => undefined}
            />
        );
        expect(
            attrOf(screen.getByLabelText("Email Address"), "autocomplete")
        ).toBe("email");
    });
});
