import { describe, expect, it } from "@jest/globals";

import { CardActions, HgButton } from "@/components/common/HgButton";
import { render, screen, type UiElement } from "@/test/ui";

// NativeWind classes compile away on web; the native test renderer keeps them on the host
const classesOf = (el: UiElement) => String(el.props.className);

describe("HgButton", () => {
    it("keeps v-btn's 64px minimum width, slim or not", async () => {
        await render(
            <>
                <HgButton text="OK" testID="regular" />
                <HgButton text="OK" slim testID="slim" />
            </>
        );
        expect(classesOf(screen.getByTestId("regular"))).toMatch(
            /\bmin-w-\[64px\]/
        );
        expect(classesOf(screen.getByTestId("slim"))).toMatch(
            /\bmin-w-\[64px\]/
        );
    });

    it("has v-btn's 16px side padding in either case, and 8px when slim or inside card actions", async () => {
        await render(
            <>
                <HgButton text="Upper" testID="upper" />
                <HgButton text="Mixed" uppercase={false} testID="mixed" />
                <HgButton text="Slim" slim testID="slim" />
                <CardActions>
                    <HgButton text="In actions" testID="actions" />
                    <HgButton text="Not slim" slim={false} testID="not-slim" />
                </CardActions>
            </>
        );
        expect(classesOf(screen.getByTestId("upper"))).toMatch(/\bpx-4\b/);
        expect(classesOf(screen.getByTestId("mixed"))).toMatch(/\bpx-4\b/);
        expect(classesOf(screen.getByTestId("slim"))).toMatch(/\bpx-2\b/);
        expect(classesOf(screen.getByTestId("actions"))).toMatch(/\bpx-2\b/);
        expect(classesOf(screen.getByTestId("not-slim"))).toMatch(/\bpx-4\b/);
    });

    it("draws a border only on the outlined variants", async () => {
        await render(
            <>
                <HgButton text="P" testID="primary" />
                <HgButton text="E" variant="error" testID="error" />
                <HgButton text="L" variant="link" testID="link" />
                <HgButton text="S" variant="secondary" testID="secondary" />
                <HgButton
                    text="ES"
                    variant="error-secondary"
                    testID="error-secondary"
                />
            </>
        );
        for (const id of ["primary", "error", "link"]) {
            expect(classesOf(screen.getByTestId(id))).not.toMatch(/\bborder\b/);
        }
        for (const id of ["secondary", "error-secondary"]) {
            expect(classesOf(screen.getByTestId(id))).toMatch(/\bborder\b/);
        }
    });

    it("tints with v-btn's overlay on hover and keyboard focus: 4 % and 12 % of the label colour, doubled on a fill", async () => {
        await render(
            <>
                <HgButton text="P" testID="primary" />
                <HgButton text="L" variant="link" testID="link" />
            </>
        );
        expect(classesOf(screen.getByTestId("primary"))).toMatch(/\bgroup\b/);
        const [filled, text] = screen
            .getAllByTestId("button-overlay")
            .map(classesOf);
        expect(filled).toMatch(/\bopacity-0\b/);
        expect(filled).toContain("bg-on-primary");
        expect(filled).toContain("group-hover:opacity-[.08]");
        expect(filled).toContain("web:group-focus-visible:opacity-[.24]");
        expect(filled).toContain("native:group-focus:opacity-[.24]");
        expect(text).toContain("bg-link");
        expect(text).toContain("group-hover:opacity-[.04]");
        expect(text).toContain("web:group-focus-visible:opacity-[.12]");
        expect(text).toContain("native:group-focus:opacity-[.12]");
    });
});
