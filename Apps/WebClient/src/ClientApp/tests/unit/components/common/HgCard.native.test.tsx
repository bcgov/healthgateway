import { describe, expect, it } from "@jest/globals";

import { HgCard } from "@/components/common";
import { render, screen } from "@/test/ui";

// NativeWind classes compile away in the web tests (in the browser they reach the DOM); the native test renderer
// keeps them
describe("HgCard", () => {
    it("is an elevated card with no border (HgCardComponent since healthgateway d7ab5c429)", async () => {
        await render(
            <HgCard title="Labs" onPress={() => undefined} testID="card" />
        );
        expect(screen.getByTestId("card").props.className).not.toMatch(
            /\bborder\b/
        );
    });

    it("shades on hover and press, and wears its button's keyboard focus round the whole card on web", async () => {
        await render(
            <>
                <HgCard
                    title="Labs"
                    onPress={() => undefined}
                    onRemove={() => undefined}
                    testID="card"
                />
                <HgCard
                    compact
                    title="Notes"
                    onPress={() => undefined}
                    onRemove={() => undefined}
                    testID="compact"
                />
            </>
        );
        const menus = screen.getAllByLabelText("Menu");
        expect(menus).toHaveLength(2);
        for (const [id, label] of [
            ["card", "Labs"],
            ["compact", "Notes"],
        ]) {
            const host = screen.getByTestId(id);
            const card = String(host.props.className);
            // global.css draws the ring round the host while its target has keyboard focus
            expect(card).toMatch(/\bhg-card-focus-host\b/);
            expect(card).toMatch(/\bhover:bg-surface-hover\b/);
            expect(card).toMatch(/\bactive:bg-surface-hover\b/);
            const control = screen.getByLabelText(label);
            expect(String(control.props.className)).toMatch(
                /\bhg-card-focus-target\b/
            );
            // :has() only matches a target inside its host
            let node = control.parent;
            while (node && node !== host) {
                node = node.parent;
            }
            expect(node).toBe(host);
            // pointer presses go to the card, which shades
            expect(control.props.pointerEvents).toBe("none");
        }
        // the ⋮ button keeps its own ring
        for (const menu of menus) {
            expect(String(menu.props.className)).not.toMatch(
                /\bhg-card-focus-target\b/
            );
        }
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
        expect(screen.queryByText(description)).toBeNull();
        expect(
            screen.getByLabelText("Medications").props.accessibilityHint
        ).toBe(description);
    });
});
