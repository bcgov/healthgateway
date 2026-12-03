import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent } from "@testing-library/react";

import { HgSelect } from "@/components/common/HgSelect";
import { expectNoAxeViolations } from "@/test/axe";
import { attrOf, press, pressKey, render, screen } from "@/test/ui";

const items = [
    { title: "One", value: "1" },
    { title: "Two", value: "2" },
];

describe("HgSelect (v-select)", () => {
    it("opens with no backdrop, under its field, and closes on a press outside", async () => {
        await render(
            <HgSelect
                testID="s"
                label="Record Type"
                items={items}
                value={undefined}
                onChange={jest.fn()}
            />
        );
        await press(screen.getByTestId("s"));
        const menu = document.querySelector(
            ".v-overlay--active.v-menu"
        ) as HTMLElement;
        expect(menu.querySelectorAll(".v-list-item")).toHaveLength(2);
        expect(menu.parentElement).toBe(document.body);
        // cy.vSelect sends mousedown to the field after opening it
        await act(async () => {
            fireEvent.mouseDown(screen.getByTestId("s"));
        });
        expect(screen.getByText("Two")).toBeTruthy();
        await act(async () => {
            fireEvent.mouseDown(document.body);
        });
        expect(screen.queryByText("Two")).toBeNull();
    });

    it("the field says it opens a list and whether the list is open", async () => {
        await render(
            <HgSelect
                testID="s"
                hint="Pick"
                items={items}
                value={undefined}
                onChange={() => undefined}
            />
        );
        const field = screen.getByTestId("s");
        expect(attrOf(field, "aria-haspopup")).toBe("listbox");
        expect(attrOf(field, "aria-expanded")).toBe("false");
        await press(field);
        expect(attrOf(screen.getByTestId("s"), "aria-expanded")).toBe("true");
    });

    it("the list is a listbox of options, the first focused on open, Down moves the focus; axe is clean", async () => {
        await render(
            <HgSelect
                testID="s"
                label="Record Type"
                items={items}
                value="2"
                onChange={() => undefined}
            />
        );
        await press(screen.getByTestId("s"));
        const list = document.querySelector('[role="listbox"]') as HTMLElement;
        expect(list).not.toBeNull();
        const options = [...list.querySelectorAll('[role="option"]')];
        expect(options.map((o) => o.textContent)).toEqual(["One", "Two"]);
        expect(options.map((o) => o.getAttribute("aria-selected"))).toEqual([
            "false",
            "true",
        ]);
        expect(document.activeElement).toBe(options[0]);
        await pressKey(list, "ArrowDown");
        expect(document.activeElement).toBe(options[1]);
        await expectNoAxeViolations(list);
    });
});
