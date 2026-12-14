import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { DateTime, Settings } from "luxon";
import { Dimensions } from "react-native";

import { AppModal } from "@/components/common/AppModal";
import { Dialog } from "@/components/common/Dialog";
import { HgDatePicker } from "@/components/common/HgDatePicker";
import { expectNoAxeViolations } from "@/test/axe";
import { setBreakpoint } from "@/test/breakpointMock";
import { updateStores } from "@/test/fixtures";
import { press, render, screen } from "@/test/ui";
import { pacificTimeZone } from "@/utils/dateUtil";

/** A key's keydown from the focused element. */
const keydown = (key: string, shiftKey = false) =>
    updateStores(() =>
        (document.activeElement ?? document.body).dispatchEvent(
            new KeyboardEvent("keydown", {
                key,
                shiftKey,
                bubbles: true,
                cancelable: true,
            })
        )
    );

const focusedName = () => document.activeElement?.getAttribute("aria-label");

/** A tap as a browser sends it: pointerdown, then click (mobile Safari sends no click on a plain area). */
const tap = (target: Element, click = true) =>
    updateStores(() => {
        target.dispatchEvent(
            new MouseEvent("pointerdown", { bubbles: true, cancelable: true })
        );
        if (click) {
            target.dispatchEvent(
                new MouseEvent("click", { bubbles: true, cancelable: true })
            );
        }
    });

/** A Tab (or Shift+Tab) keydown from the focused element. */
const tabKey = (shiftKey = false) => keydown("Tab", shiftKey);

/** Sets the window react-native-web reads (the root element's client size; jsdom's is 0 by 0). */
const setWindow = (width: number, height: number) => {
    Object.defineProperty(document.documentElement, "clientWidth", {
        configurable: true,
        value: width,
    });
    Object.defineProperty(document.documentElement, "clientHeight", {
        configurable: true,
        value: height,
    });
    globalThis.dispatchEvent(new Event("resize"));
};

/** Puts back jsdom's own window size, which `setWindow` covers on the root element. */
const resetWindow = () => {
    Reflect.deleteProperty(document.documentElement, "clientWidth");
    Reflect.deleteProperty(document.documentElement, "clientHeight");
    globalThis.dispatchEvent(new Event("resize"));
};

/** Runs `run` with the clock stopped at a Pacific time, so a test of today doesn't depend on when it runs. */
async function atPacificTime(iso: string, run: () => Promise<void>) {
    const now = Settings.now;
    const frozen = DateTime.fromISO(iso, { zone: pacificTimeZone }).toMillis();
    Settings.now = () => frozen;
    try {
        await run();
    } finally {
        Settings.now = now;
    }
}

/** The calendar's focusable controls, in tab order. */
const focusableInMenu = () =>
    [
        ...screen
            .getByTestId("date-picker-menu")
            .querySelectorAll<HTMLElement>('[tabindex]:not([tabindex="-1"])'),
    ].filter((el) => el.getAttribute("aria-disabled") !== "true");

const escapeKeyup = () =>
    updateStores(() =>
        document.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape" }))
    );

describe("HgDatePicker (HgDatePickerComponent port)", () => {
    it("closes the calendar on Escape and returns focus to its button", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        const button = screen.getByLabelText("Open calendar");
        await press(button);
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
        escapeKeyup();
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
        expect(document.activeElement).toBe(button);
    });

    it("in a dialog, Escape closes the calendar first and the dialog only on the next press", async () => {
        const onRequestClose = jest.fn<() => void>();
        await render(
            <AppModal transparent onRequestClose={onRequestClose}>
                <HgDatePicker value="2026-10-30" onChange={() => undefined} />
            </AppModal>
        );
        // react-native-web makes a modal active (so Escape reaches it) when its fade-in ends; jsdom never animates
        updateStores(() => {
            for (
                let el = document.querySelector("[aria-modal]")?.parentElement;
                el && el !== document.body;
                el = el.parentElement
            ) {
                el.dispatchEvent(new Event("animationend", { bubbles: true }));
            }
        });
        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        await press(screen.getByLabelText("Open calendar"));
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
        escapeKeyup();
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
        expect(onRequestClose).not.toHaveBeenCalled();
        escapeKeyup();
        expect(onRequestClose).toHaveBeenCalledTimes(1);
    });

    it("jumps to a far year through the year and month grids", async () => {
        const onChange = jest.fn<(iso: string) => void>();
        await render(<HgDatePicker value="2026-10-30" onChange={onChange} />);
        await press(screen.getByLabelText("Open calendar"));

        await press(screen.getByLabelText(/, change year$/));
        expect(screen.getByTestId("date-picker-years")).toBeTruthy();
        expect(screen.getByText("2016–2027")).toBeTruthy();
        // four pages back: 2016 → 1968
        for (let i = 0; i < 4; i++) {
            await press(screen.getByLabelText("Previous years"));
        }
        expect(screen.getByText("1968–1979")).toBeTruthy();
        await press(screen.getByLabelText("1975"));

        expect(screen.getByTestId("date-picker-months")).toBeTruthy();
        await press(screen.getByLabelText("March 1975"));

        expect(screen.getByLabelText(/, change month$/)).toBeTruthy();
        expect(screen.getByText("March")).toBeTruthy();
        await press(screen.getByLabelText("Friday, March 14, 1975"));
        expect(onChange).toHaveBeenCalledWith("1975-03-14");
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
    });

    it("the month button opens the month grid for the shown year", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        await press(screen.getByLabelText(/, change month$/));
        expect(screen.getByTestId("date-picker-months")).toBeTruthy();
        await press(screen.getByLabelText("Next year"));
        await press(screen.getByLabelText("January 2027"));
        expect(screen.getByText("January")).toBeTruthy();
        expect(screen.getByText("2027")).toBeTruthy();
    });

    it("keeps a day before a minimum given in another time zone disabled", async () => {
        // midnight UTC on June 10 is still June 9 in Pacific time, whose end passes that instant
        await render(
            <HgDatePicker
                value="2020-06-15"
                onChange={() => undefined}
                minDate={DateTime.fromISO("2020-06-10", { zone: "utc" })}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        expect(
            screen
                .getByLabelText("Tuesday, June 9, 2020")
                .getAttribute("aria-disabled")
        ).toBe("true");
        expect(
            screen
                .getByLabelText("Wednesday, June 10, 2020")
                .getAttribute("aria-disabled")
        ).not.toBe("true");
    });

    // Adak's midnight is two hours after Pacific's in June, so June 11 is the first Pacific day at or after the minimum
    const adakJune10 = DateTime.fromISO("2020-06-10", {
        zone: "America/Adak",
    });

    it("keeps its days Pacific days when the minimum is in another time zone", async () => {
        await render(
            <HgDatePicker
                value="2020-06-15"
                onChange={() => undefined}
                minDate={adakJune10}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        expect(
            screen
                .getByLabelText("Wednesday, June 10, 2020")
                .getAttribute("aria-disabled")
        ).toBe("true");
        expect(
            screen
                .getByLabelText("Thursday, June 11, 2020")
                .getAttribute("aria-disabled")
        ).not.toBe("true");
    });

    it("the keys stop at the first Pacific day a minimum in another time zone allows", async () => {
        const onChange = jest.fn<(iso: string) => void>();
        await render(
            <HgDatePicker
                value="2020-07-15"
                onChange={onChange}
                minDate={adakJune10}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        keydown("PageUp");
        keydown("PageUp");
        expect(focusedName()).toBe("Thursday, June 11, 2020");
        keydown("Enter");
        expect(onChange).toHaveBeenCalledWith("2020-06-11");
    });

    it("disables a month with no day that can be picked", async () => {
        // midnight UTC on June 1 is in Pacific May 31, which is before the minimum, as is the rest of May
        await render(
            <HgDatePicker
                value="2020-06-15"
                onChange={() => undefined}
                minDate={DateTime.fromISO("2020-06-01", { zone: "utc" })}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        expect(
            screen
                .getByLabelText("Previous month")
                .getAttribute("aria-disabled")
        ).toBe("true");
        await press(screen.getByLabelText("June, change month"));
        expect(
            screen.getByLabelText("May 2020").getAttribute("aria-disabled")
        ).toBe("true");
        expect(
            screen.getByLabelText("June 2020").getAttribute("aria-disabled")
        ).not.toBe("true");
    });

    it("disables years and arrows outside the min and max dates", async () => {
        await render(
            <HgDatePicker
                value="2026-10-30"
                onChange={() => undefined}
                minDate={DateTime.fromISO("2020-06-01", {
                    zone: pacificTimeZone,
                })}
                maxDate={DateTime.fromISO("2027-12-31", {
                    zone: pacificTimeZone,
                })}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        await press(screen.getByLabelText(/, change year$/));
        expect(
            screen.getByLabelText("2019").getAttribute("aria-disabled")
        ).toBe("true");
        expect(
            screen.getByLabelText("2020").getAttribute("aria-disabled")
        ).not.toBe("true");
        expect(
            screen
                .getByLabelText("Previous years")
                .getAttribute("aria-disabled")
        ).toBe("true");
        expect(
            screen.getByLabelText("Next years").getAttribute("aria-disabled")
        ).toBe("true");
    });

    it("closes on a tap elsewhere in a dialog, whose card stops clicks", async () => {
        await render(
            <Dialog visible inline title="Add a note">
                <HgDatePicker value="2026-10-30" onChange={() => undefined} />
            </Dialog>
        );
        await press(screen.getByLabelText("Open calendar"));
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
        tap(screen.getByText("Add a note"));
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
    });

    it("closes on a tap on the page that sends no click, as mobile Safari does", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        tap(document.body, false);
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
    });

    it("stays open on a tap inside the calendar", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        tap(screen.getByTestId("date-picker-menu"));
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
    });

    it("rings today and announces it as the current date", async () => {
        // late evening, when the UTC date is already the next day
        await atPacificTime("2026-11-15T22:30", async () => {
            await render(<HgDatePicker value="" onChange={() => undefined} />);
            await press(screen.getByLabelText("Open calendar"));
            const todayCells = screen
                .getByTestId("date-picker-menu")
                .querySelectorAll('[aria-current="date"]');
            expect(todayCells).toHaveLength(1);
            expect(todayCells[0].getAttribute("aria-label")).toBe(
                "Sunday, November 15, 2026"
            );
            // with nothing selected, today takes focus
            expect(document.activeElement).toBe(todayCells[0]);
        });
    });

    it("focuses the selected day on opening, then the active cell of each overlay", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        expect(document.activeElement).toBe(
            screen.getByLabelText("Friday, October 30, 2026")
        );
        await press(screen.getByLabelText(/, change year$/));
        expect(document.activeElement).toBe(screen.getByLabelText("2026"));
        await press(screen.getByLabelText("2025"));
        // the selected month is in 2026, so the shown month takes focus
        expect(document.activeElement).toBe(
            screen.getByLabelText("October 2025")
        );
        await press(screen.getByLabelText("March 2025"));
        // a month with no selected day and no today: its first day
        expect(document.activeElement).toBe(
            screen.getByLabelText("Saturday, March 1, 2025")
        );
    });

    it("Tab past the last control closes it and returns focus to the calendar button", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        const button = screen.getByLabelText("Open calendar");
        await press(button);
        const controls = focusableInMenu();
        // within the calendar, Tab is the browser's
        updateStores(() => controls[1].focus());
        tabKey();
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
        updateStores(() => controls.at(-1)?.focus());
        tabKey();
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
        expect(document.activeElement).toBe(button);
    });

    it("Shift+Tab before the first control closes it and returns focus to the calendar button", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        const button = screen.getByLabelText("Open calendar");
        await press(button);
        updateStores(() => screen.getByLabelText("Previous month").focus());
        tabKey(true);
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
        expect(document.activeElement).toBe(button);
    });

    it("Tab from a clicked cell that is not a tab stop goes to the grid's tab stop", async () => {
        await render(
            <HgDatePicker
                value="2026-10-30"
                maxDate={DateTime.fromISO("2026-10-30", {
                    zone: pacificTimeZone,
                })}
                onChange={() => undefined}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        // a click focuses a disabled day, which has tabindex -1
        updateStores(() =>
            screen.getByLabelText("Saturday, October 31, 2026").focus()
        );
        tabKey();
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
        expect(focusedName()).toBe("Friday, October 30, 2026");
    });

    it("Enter and Space on a clicked disabled day pick nothing, not the grid's tab stop", async () => {
        const onChange = jest.fn();
        await render(
            <HgDatePicker
                value="2026-10-30"
                maxDate={DateTime.fromISO("2026-10-30", {
                    zone: pacificTimeZone,
                })}
                onChange={onChange}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        updateStores(() =>
            screen.getByLabelText("Saturday, October 31, 2026").focus()
        );
        keydown("Enter");
        keydown(" ");
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByTestId("date-picker-menu")).toBeTruthy();
    });

    it("keeps the shown month within the min and max dates when the year arrows pass them", async () => {
        // a fixed November, so the max date is in the next year and "Next year" can be pressed whenever this runs
        await atPacificTime("2026-11-15T12:00", async () => {
            const today = DateTime.local({ zone: pacificTimeZone });
            await render(
                <HgDatePicker
                    value=""
                    minDate={today.minus({ months: 2 })}
                    maxDate={today.plus({ months: 2 })}
                    onChange={() => undefined}
                />
            );
            const button = screen.getByLabelText("Open calendar");
            await press(button);
            await press(screen.getByLabelText(/, change month$/));
            await press(screen.getByLabelText("Next year"));
            escapeKeyup();
            await press(button);
            // the reopened month is the last allowed one, not November 2027, so it still has a day to focus
            expect(
                screen
                    .getByTestId("date-picker-days")
                    .getAttribute("aria-label")
            ).toBe("January 2027");
            expect(document.activeElement?.getAttribute("role")).toBe(
                "gridcell"
            );
        });
    });

    it("opens above the field when the window has no room below", async () => {
        setWindow(1000, 600);
        const rect = jest
            .spyOn(HTMLElement.prototype, "getBoundingClientRect")
            .mockReturnValue({ top: 540, bottom: 580, right: 500 } as DOMRect);
        // jsdom lays nothing out: the calendar's height
        const offsetHeight = jest
            .spyOn(HTMLElement.prototype, "offsetHeight", "get")
            .mockReturnValue(300);
        try {
            await render(
                <HgDatePicker value="2026-10-30" onChange={() => undefined} />
            );
            await press(screen.getByLabelText("Open calendar"));
            expect(screen.getByTestId("date-picker-menu").style.top).toBe(
                `${540 - 16 - 300}px`
            );
        } finally {
            rect.mockRestore();
            offsetHeight.mockRestore();
            updateStores(resetWindow);
        }
    });

    it("closes when focus moves outside it", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        const outside = document.createElement("button");
        document.body.append(outside);
        updateStores(() =>
            screen.getByLabelText("Friday, October 30, 2026").dispatchEvent(
                new FocusEvent("focusout", {
                    bubbles: true,
                    relatedTarget: outside,
                })
            )
        );
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
        outside.remove();
    });
});

describe("HgDatePicker accessibility (WAI-ARIA date picker dialog)", () => {
    it("the calendar button reports the dialog it opens and whether it is open", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        const button = screen.getByLabelText("Open calendar");
        expect(button.getAttribute("aria-haspopup")).toBe("dialog");
        expect(button.getAttribute("aria-expanded")).toBe("false");
        await press(button);
        expect(button.getAttribute("aria-expanded")).toBe("true");
    });

    it("is a labelled modal dialog holding a grid of rows, column headers and cells", async () => {
        await render(
            <HgDatePicker
                label="Date of Birth"
                value="2026-10-30"
                onChange={() => undefined}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        const menu = screen.getByTestId("date-picker-menu");
        expect(menu.getAttribute("role")).toBe("dialog");
        expect(menu.getAttribute("aria-modal")).toBe("true");
        expect(menu.getAttribute("aria-label")).toBe("Choose date of birth");

        const grid = screen.getByTestId("date-picker-days");
        expect(grid.getAttribute("role")).toBe("grid");
        expect(grid.getAttribute("aria-label")).toBe("October 2026");
        expect(grid.querySelectorAll('[role="row"]')).toHaveLength(7);
        const headers = [...grid.querySelectorAll('[role="columnheader"]')].map(
            // what a screen reader reads: the visible "Mo" is hidden from it, the full name is not
            (h) =>
                [...h.children]
                    .filter((c) => c.getAttribute("aria-hidden") !== "true")
                    .map((c) => c.textContent)
                    .join("")
        );
        expect(headers).toEqual([
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
        ]);
        const cells = grid.querySelectorAll('[role="gridcell"]');
        expect(cells).toHaveLength(42);
        // one tab stop, on the selected day, which is the only one aria-selected
        const stops = grid.querySelectorAll('[tabindex="0"]');
        expect(stops).toHaveLength(1);
        expect(stops[0].getAttribute("aria-label")).toBe(
            "Friday, October 30, 2026"
        );
        const selectedCells = grid.querySelectorAll('[aria-selected="true"]');
        expect(selectedCells).toHaveLength(1);
        expect(selectedCells[0]).toBe(stops[0]);
    });

    it("names the header buttons by what they show", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        expect(screen.getByLabelText("October, change month")).toBeTruthy();
        expect(screen.getByLabelText("2026, change year")).toBeTruthy();
    });

    it("moves through days with the arrows, Home/End and Page Up/Down, and picks with Enter", async () => {
        const onChange = jest.fn<(iso: string) => void>();
        await render(<HgDatePicker value="2026-10-30" onChange={onChange} />);
        const button = screen.getByLabelText("Open calendar");
        await press(button);
        expect(focusedName()).toBe("Friday, October 30, 2026");
        keydown("ArrowRight");
        expect(focusedName()).toBe("Saturday, October 31, 2026");
        keydown("ArrowRight");
        // into November: the grid follows
        expect(focusedName()).toBe("Sunday, November 1, 2026");
        expect(
            screen.getByTestId("date-picker-days").getAttribute("aria-label")
        ).toBe("November 2026");
        keydown("ArrowUp");
        expect(focusedName()).toBe("Sunday, October 25, 2026");
        keydown("Home");
        expect(focusedName()).toBe("Monday, October 19, 2026");
        keydown("End");
        expect(focusedName()).toBe("Sunday, October 25, 2026");
        keydown("ArrowDown");
        expect(focusedName()).toBe("Sunday, November 1, 2026");
        keydown("PageDown");
        expect(focusedName()).toBe("Tuesday, December 1, 2026");
        keydown("PageUp", true);
        expect(focusedName()).toBe("Monday, December 1, 2025");
        keydown("Enter");
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith("2025-12-01");
        expect(screen.queryByTestId("date-picker-menu")).toBeNull();
        expect(document.activeElement).toBe(button);
    });

    it("picks with Space", async () => {
        const onChange = jest.fn<(iso: string) => void>();
        await render(<HgDatePicker value="2026-10-30" onChange={onChange} />);
        await press(screen.getByLabelText("Open calendar"));
        keydown("ArrowLeft");
        keydown(" ");
        expect(onChange).toHaveBeenCalledWith("2026-10-29");
    });

    it("the keys stop at minDate and maxDate", async () => {
        await render(
            <HgDatePicker
                value="2026-10-30"
                minDate={DateTime.fromISO("2026-10-10", {
                    zone: pacificTimeZone,
                })}
                maxDate={DateTime.fromISO("2026-11-05", {
                    zone: pacificTimeZone,
                })}
                onChange={() => undefined}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        keydown("PageUp");
        expect(focusedName()).toBe("Saturday, October 10, 2026");
        keydown("ArrowLeft");
        expect(focusedName()).toBe("Saturday, October 10, 2026");
        keydown("PageDown");
        expect(focusedName()).toBe("Thursday, November 5, 2026");
    });

    it("moves through the year grid onto the next page, and Enter opens its months", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        await press(screen.getByLabelText("2026, change year"));
        expect(focusedName()).toBe("2026");
        keydown("ArrowDown");
        expect(focusedName()).toBe("2029");
        expect(
            screen.getByTestId("date-picker-years").getAttribute("aria-label")
        ).toBe("2028 to 2039");
        keydown("PageUp");
        expect(focusedName()).toBe("2017");
        keydown("Enter");
        expect(screen.getByTestId("date-picker-months")).toBeTruthy();
        expect(focusedName()).toBe("October 2017");
        keydown("End");
        expect(focusedName()).toBe("December 2017");
        keydown("Enter");
        expect(focusedName()).toBe("Friday, December 1, 2017");
    });

    it("moves through the month grid into the next and previous year", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        await press(screen.getByLabelText("October, change month"));
        expect(focusedName()).toBe("October 2026");
        keydown("ArrowDown");
        expect(focusedName()).toBe("January 2027");
        expect(
            screen.getByTestId("date-picker-months").getAttribute("aria-label")
        ).toBe("2027");
        keydown("ArrowLeft");
        expect(focusedName()).toBe("December 2026");
        keydown("PageUp");
        expect(focusedName()).toBe("December 2025");
        keydown("Home");
        expect(focusedName()).toBe("January 2025");
    });

    it("has no axe violations in the day, month and year grids", async () => {
        await render(
            <HgDatePicker
                label="Date of Birth"
                value="2026-10-30"
                onChange={() => undefined}
            />
        );
        await press(screen.getByLabelText("Open calendar"));
        await expectNoAxeViolations(document.body);
        await press(screen.getByLabelText("October, change month"));
        await expectNoAxeViolations(document.body);
        await press(screen.getByLabelText("2026, change year"));
        await expectNoAxeViolations(document.body);
    });

    it("announces a change of month, but not a change of view", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        // a live region inside the calendar, which is a modal dialog
        const status = () => {
            const region = screen.getByTestId("date-picker-status");
            expect(
                screen.getByTestId("date-picker-menu").contains(region)
            ).toBe(true);
            expect(region.getAttribute("aria-live")).toBe("polite");
            return region.textContent;
        };
        expect(status()).toBe("");
        await press(screen.getByLabelText("Next month"));
        expect(status()).toBe("November 2026");
        await press(screen.getByLabelText("2026, change year"));
        expect(status()).toBe("");
        await press(screen.getByLabelText("Next years"));
        expect(status()).toBe("2028 to 2039");
    });

    it("says a month again when it is reached a second time after a change of view", async () => {
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        await press(screen.getByLabelText("Open calendar"));
        const status = () =>
            screen.getByTestId("date-picker-status").textContent;
        await press(screen.getByLabelText("Next month"));
        expect(status()).toBe("November 2026");
        await press(screen.getByLabelText("November, change month"));
        await press(screen.getByLabelText("December 2026"));
        expect(status()).toBe("");
        await press(screen.getByLabelText("Previous month"));
        expect(status()).toBe("November 2026");
    });
});

describe("HgDatePicker on a phone", () => {
    afterEach(() =>
        updateStores(() => {
            setBreakpoint(1366);
            resetWindow();
        })
    );

    it("centres the calendar in the window, as VueDatePicker's centered", async () => {
        setWindow(400, 800);
        setBreakpoint(400, 800);
        await render(
            <HgDatePicker value="2026-10-30" onChange={() => undefined} />
        );
        expect(Dimensions.get("window").width).toBe(400);
        await press(screen.getByLabelText("Open calendar"));
        const menu = screen.getByTestId("date-picker-menu");
        expect(menu.style.left).toBe(`${(400 - 280) / 2}px`);
    });
});
