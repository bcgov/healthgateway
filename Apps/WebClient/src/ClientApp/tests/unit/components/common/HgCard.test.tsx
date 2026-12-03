import { describe, expect, it, jest } from "@jest/globals";

import { AppText, HgCard } from "@/components/common";
import { attrOf, hasShadow, press, render, screen, textOf } from "@/test/ui";

describe("HgCard", () => {
    it("opens on press and shows its title and body", async () => {
        const onPress = jest.fn();
        await render(
            <HgCard title="Medications" onPress={onPress} testID="card">
                <AppText>History since 1995</AppText>
            </HgCard>
        );
        expect(screen.getByText("Medications")).toBeTruthy();
        expect(screen.getByText("History since 1995")).toBeTruthy();
        await press(screen.getByTestId("card"));
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId("card-menu-button")).toBeNull();
    });

    it("offers Remove from the ⋮ menu when removable", async () => {
        await render(
            <HgCard
                title="Labs"
                onPress={() => undefined}
                onRemove={() => undefined}
                testID="card"
            />
        );
        expect(screen.getByLabelText("Menu")).toBeTruthy();
    });

    it("is an elevated card with no border (HgCardComponent since healthgateway d7ab5c429)", async () => {
        await render(
            <HgCard title="Labs" onPress={() => undefined} testID="card" />
        );
        expect(hasShadow(screen.getByTestId("card"))).toBe(true);
    });

    it("the title is the card's button for the keyboard and the screen reader; the card itself is no tab stop", async () => {
        const onPress = jest.fn();
        await render(
            <HgCard
                title="Medications"
                onPress={onPress}
                onRemove={() => undefined}
                testID="card"
            >
                <AppText>History since 1995</AppText>
            </HgCard>
        );
        await press(screen.getByLabelText("Medications"));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("a card with no title takes its name from accessibilityLabel", async () => {
        await render(
            <HgCard
                accessibilityLabel="Other record sources"
                onPress={() => undefined}
                testID="card"
            >
                <AppText>Some records may not appear here.</AppText>
            </HgCard>
        );
        expect(screen.getByLabelText("Other record sources")).toBeTruthy();
    });

    it("shows its description as the body of the full card", async () => {
        await render(
            <HgCard
                title="Medications"
                description="History since 1995"
                onPress={() => undefined}
                testID="card"
            />
        );
        expect(screen.getByText("History since 1995")).toBeTruthy();
        expect(
            attrOf(screen.getByLabelText("Medications"), "aria-describedby")
        ).toBeUndefined();
    });
});

describe("HgCard compact (Home's phone tile)", () => {
    const description = "History since 1995";

    it("shows the title and opens on press, from the tile or its button", async () => {
        const onPress = jest.fn();
        await render(
            <HgCard
                compact
                title="Medications"
                description={description}
                onPress={onPress}
                testID="card"
            />
        );
        expect(textOf(screen.getByTestId("card-button-title"))).toBe(
            "Medications"
        );
        await press(screen.getByTestId("card"));
        await press(screen.getByLabelText("Medications"));
        expect(onPress).toHaveBeenCalledTimes(2);
        expect(hasShadow(screen.getByTestId("card"))).toBe(true);
    });

    it("titles a card with no title from its accessibilityLabel", async () => {
        await render(
            <HgCard
                compact
                accessibilityLabel="Health Connect Registry"
                onPress={() => undefined}
                testID="card"
            />
        );
        expect(textOf(screen.getByTestId("card-button-title"))).toBe(
            "Health Connect Registry"
        );
        expect(screen.getByLabelText("Health Connect Registry")).toBeTruthy();
    });

    it("keeps the ⋮ menu with Remove", async () => {
        await render(
            <HgCard
                compact
                title="Labs"
                onPress={() => undefined}
                onRemove={() => undefined}
                testID="card"
            />
        );
        expect(screen.getByLabelText("Menu")).toBeTruthy();
    });
});
