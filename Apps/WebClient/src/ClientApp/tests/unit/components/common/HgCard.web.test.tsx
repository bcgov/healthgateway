import { describe, expect, it, jest } from "@jest/globals";

import { AppText, HgCard } from "@/components/common";
import { expectNoAxeViolations } from "@/test/axe";
import { attrOf, press, render, screen, tagOf, waitFor } from "@/test/ui";

// the menu is anchored with measureInWindow, which the native test renderer never answers, so only web opens it
describe("HgCard", () => {
    it("offers Remove from the ⋮ menu when removable", async () => {
        const onRemove = jest.fn();
        await render(
            <HgCard
                title="Labs"
                onPress={() => undefined}
                onRemove={onRemove}
                testID="card"
            />
        );
        await press(screen.getByTestId("card-menu-button"));
        await waitFor(() =>
            expect(screen.getByTestId("remove-quick-link-button")).toBeTruthy()
        );
        await press(screen.getByTestId("remove-quick-link-button"));
        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it("the title is the card's button for the keyboard and the screen reader; the card itself is no tab stop", async () => {
        await render(
            <HgCard
                title="Medications"
                onPress={() => undefined}
                onRemove={() => undefined}
                testID="card"
            >
                <AppText>History since 1995</AppText>
            </HgCard>
        );
        expect(tagOf(screen.getByLabelText("Medications"))).toBe("button");
        expect(attrOf(screen.getByTestId("card"), "tabindex")).toBe("-1");
        const menu = screen.getByTestId("card-menu-button");
        expect(attrOf(menu, "aria-haspopup")).toBe("menu");
        expect(attrOf(menu, "aria-expanded")).toBe("false");
        await expectNoAxeViolations(screen.getByTestId("card"));
    });
});

describe("HgCard compact (Home's phone tile)", () => {
    const description = "History since 1995";

    it("leaves the description off the tile: it describes the button for the screen reader", async () => {
        await render(
            <HgCard
                compact
                title="Medications"
                description={description}
                onPress={() => undefined}
                testID="card"
            />
        );
        const control = screen.getByLabelText("Medications");
        // react-native-web drops accessibilityHint: hidden text describes the button instead
        const describedBy = attrOf(control, "aria-describedby")!;
        expect(document.getElementById(describedBy)?.textContent).toBe(
            description
        );
        expect(tagOf(control)).toBe("button");
        await expectNoAxeViolations(screen.getByTestId("card"));
    });

    it("keeps the ⋮ menu with Remove", async () => {
        const onRemove = jest.fn();
        await render(
            <HgCard
                compact
                title="Labs"
                onPress={() => undefined}
                onRemove={onRemove}
                testID="card"
            />
        );
        await press(screen.getByTestId("card-menu-button"));
        await waitFor(() =>
            expect(screen.getByTestId("remove-quick-link-button")).toBeTruthy()
        );
        await press(screen.getByTestId("remove-quick-link-button"));
        expect(onRemove).toHaveBeenCalledTimes(1);
    });
});
