import { DateTime } from "luxon";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pressable, type Role, useWindowDimensions, View } from "react-native";

import { useBreakpoint } from "@/hooks/useBreakpoint";
import { useThemeColors } from "@/hooks/useTheme";
import { cn } from "@/utils/cn";
import { formatDate, fromIsoDate, pacificTimeZone } from "@/utils/dateUtil";

import { AppText } from "./AppText";
import { DateTextField } from "./DateTextField";
import {
    defaultMaxDate,
    defaultMinDate,
    type HgDatePickerProps,
} from "./HgDatePicker.shared";
import { Icon } from "./Icon";
import { LiveRegion, VisuallyHidden } from "./LiveRegion";

export type { HgDatePickerProps } from "./HgDatePicker.shared";

// column headers, Monday first: what is shown, and what a screen reader reads
const weekdays = [
    ["Mo", "Monday"],
    ["Tu", "Tuesday"],
    ["We", "Wednesday"],
    ["Th", "Thursday"],
    ["Fr", "Friday"],
    ["Sa", "Saturday"],
    ["Su", "Sunday"],
] as const;

// which grid the calendar shows: VueDatePicker's day calendar, or its month and year overlays
type CalendarView = "days" | "months" | "years";

// years per page of the year grid (4 rows of 3)
const yearsPerPage = 12;

// first year of the page of the year grid that holds `year`
const yearPageStart = (year: number): number =>
    Math.floor(year / yearsPerPage) * yearsPerPage;

/** Six weeks (VueDatePicker six-weeks="append"), Monday first, covering `month`. */
function monthGrid(month: DateTime): DateTime[] {
    const first = month.startOf("month");
    const start = first.minus({ days: first.weekday - 1 });
    return Array.from({ length: 42 }, (_, i) => start.plus({ days: i }));
}

const en = { locale: "en-US" };

// the unit a view's cells stand for, and the key of the cell holding `date` in that view
const unitOf = { days: "day", months: "month", years: "year" } as const;
const keyOf = (view: CalendarView, date: DateTime): string =>
    date.toFormat(
        view === "days" ? "yyyy-MM-dd" : view === "months" ? "yyyy-MM" : "yyyy"
    );

// rows of `size` (the grid's rows)
function rowsOf<T>(items: T[], size: number): T[][] {
    return Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
        items.slice(i * size, i * size + size)
    );
}

// a cell of the day, month or year grid
interface Cell {
    key: string;
    date: DateTime;
    /** what is shown: "30", "Oct", "2026" */
    label: string;
    /** what a screen reader reads: "Friday, October 30, 2026", "October 2026", "2026" */
    name: string;
    selected: boolean;
    disabled: boolean;
    /** a day of the month before or after */
    muted?: boolean;
    today?: boolean;
    onPress: () => void;
}

// arrow-key, Home/End and Page Up/Down moves in each grid: the WAI-ARIA date picker dialog pattern
function keyboardMove(
    view: CalendarView,
    from: DateTime,
    key: string,
    shiftKey: boolean
): DateTime | undefined {
    if (view === "days") {
        switch (key) {
            case "ArrowLeft":
                return from.minus({ days: 1 });
            case "ArrowRight":
                return from.plus({ days: 1 });
            case "ArrowUp":
                return from.minus({ weeks: 1 });
            case "ArrowDown":
                return from.plus({ weeks: 1 });
            case "Home":
                return from.startOf("week");
            case "End":
                return from.endOf("week").startOf("day");
            case "PageUp":
                return from.minus(shiftKey ? { years: 1 } : { months: 1 });
            case "PageDown":
                return from.plus(shiftKey ? { years: 1 } : { months: 1 });
            default:
                return undefined;
        }
    }
    const unit = view === "months" ? "months" : "years";
    const page = view === "months" ? { years: 1 } : { years: yearsPerPage };
    switch (key) {
        case "ArrowLeft":
            return from.minus({ [unit]: 1 });
        case "ArrowRight":
            return from.plus({ [unit]: 1 });
        case "ArrowUp":
            return from.minus({ [unit]: 3 });
        case "ArrowDown":
            return from.plus({ [unit]: 3 });
        case "Home":
            return view === "months"
                ? from.startOf("year")
                : from.set({ year: yearPageStart(from.year) });
        case "End":
            return view === "months"
                ? from.set({ month: 12 })
                : from.set({
                      year: yearPageStart(from.year) + yearsPerPage - 1,
                  });
        case "PageUp":
            return from.minus(page);
        case "PageDown":
            return from.plus(page);
        default:
            return undefined;
    }
}

// The calendar's days are Pacific days, so the bounds become Pacific days once, here: the first one that starts on or
// after the start of `min`'s day, and the last one that starts on or before the end of `max`'s day. Every comparison and
// clamp after this is between Pacific dates, whatever time zone the bounds were given in.
function firstPacificDay(min: DateTime): DateTime {
    const start = min.startOf("day").setZone(pacificTimeZone);
    const day = start.startOf("day");
    return day < start ? day.plus({ days: 1 }) : day;
}
const lastPacificDay = (max: DateTime): DateTime =>
    max.endOf("day").setZone(pacificTimeZone).startOf("day");

// `month`, moved into the months that hold `first` and `last` (a year step can pass them)
const clampMonth = (month: DateTime, first: DateTime, last: DateTime) =>
    DateTime.max(
        first.startOf("month"),
        DateTime.min(last.startOf("month"), month)
    );

/**
 * Port of HgDatePickerComponent.vue on web: the masked "YYYY-MMM-DD" field with a calendar button that opens a
 * VueDatePicker-style month (auto-apply, Monday first, six rows, the selected day filled, today ringed), with its month
 * and year overlays, centred on a phone (`:centered="layoutStore.isMobile"`).
 *
 * Accessibility follows the WAI-ARIA date picker dialog pattern: the calendar is a labelled modal dialog opened by a
 * button that reports it (aria-haspopup, aria-expanded); each grid is a `grid` of `row`s and `gridcell`s with one tab
 * stop, moved by the arrow keys, Home/End and Page Up/Down, and Enter or Space picks the focused cell; the selected
 * cell is aria-selected and today aria-current; a change of month (or year, or page of years) is announced. Escape,
 * or tabbing out of it, closes it and returns focus to the calendar button (VueDatePicker's tabOutClosesMenu).
 */
export function HgDatePicker(props: HgDatePickerProps) {
    const colors = useThemeColors();
    const { width, height } = useWindowDimensions();
    const { isMobile } = useBreakpoint();
    const [popupHeight, setPopupHeight] = useState(0);
    const {
        value = "",
        onChange,
        minDate = defaultMinDate(),
        maxDate = defaultMaxDate(),
        onBlur,
        onValidityChange,
    } = props;
    const selected = value ? fromIsoDate(value) : undefined;
    const [open, setOpen] = useState(false);
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const [month, setMonth] = useState(() =>
        (selected ?? DateTime.local({ zone: pacificTimeZone })).startOf("month")
    );
    const days = useMemo(() => monthGrid(month), [month]);
    const [view, setView] = useState<CalendarView>("days");
    const [yearStart, setYearStart] = useState(() => yearPageStart(month.year));
    /** the cell the arrow keys last moved to; undefined until they do, or after the grid changes */
    const [cursor, setCursor] = useState<DateTime | undefined>();
    /** bumped to focus the grid's tab stop after the render: on opening, on changing view, on a keyboard move */
    const [focusRequest, setFocusRequest] = useState(0);

    const today = DateTime.local({ zone: pacificTimeZone }).startOf("day");
    // the first and last days that can be picked
    const first = firstPacificDay(minDate);
    const last = lastPacificDay(maxDate);
    // a month or year is allowed when it holds a day that is
    const isDisabled = (v: CalendarView, date: DateTime) =>
        date.endOf(unitOf[v]) < first || date.startOf(unitOf[v]) > last;

    function showView(next: CalendarView) {
        setView(next);
        setCursor(undefined);
        setFocusRequest((n) => n + 1);
    }

    function pickDay(day: DateTime) {
        onChange(formatDate(day, "yyyy-MM-dd"));
        onBlur?.();
        onValidityChange?.(true);
        setOpen(false);
        anchor?.focus();
    }

    const yearRange = Array.from({ length: yearsPerPage }, (_, i) =>
        DateTime.fromObject({ year: yearStart + i }, { zone: pacificTimeZone })
    );
    const cells: Cell[] =
        view === "days"
            ? days.map((day) => ({
                  key: keyOf("days", day),
                  date: day,
                  label: String(day.day),
                  name: day.toFormat("cccc, LLLL d, yyyy", en),
                  selected: selected?.hasSame(day, "day") ?? false,
                  disabled: isDisabled("days", day),
                  muted: day.month !== month.month,
                  today: day.month === month.month && day.hasSame(today, "day"),
                  onPress: () => pickDay(day),
              }))
            : view === "months"
              ? Array.from({ length: 12 }, (_, i) => {
                    const m = month.set({ month: i + 1 }).startOf("month");
                    return {
                        key: keyOf("months", m),
                        date: m,
                        label: m.toFormat("LLL", en),
                        name: m.toFormat("LLLL yyyy", en),
                        selected: selected?.hasSame(m, "month") ?? false,
                        disabled: isDisabled("months", m),
                        onPress: () => {
                            setMonth(m);
                            showView("days");
                        },
                    };
                })
              : yearRange.map((y) => ({
                    key: keyOf("years", y),
                    date: y,
                    label: String(y.year),
                    name: String(y.year),
                    selected: selected?.year === y.year,
                    disabled: isDisabled("years", y),
                    onPress: () => {
                        // keep the month, clamped into the range for that year
                        setMonth((m) =>
                            clampMonth(m.set({ year: y.year }), first, last)
                        );
                        showView("months");
                    },
                }));

    // The grid's one tab stop: the cell the arrow keys moved to, if it is shown; else the selected one; else today's
    // (the shown month or year in the overlays); else the first enabled one.
    const enabled = (key?: string) =>
        key !== undefined &&
        cells.some((c) => c.key === key && !c.disabled && !c.muted);
    const activeKey =
        [
            cursor && keyOf(view, cursor),
            selected && keyOf(view, selected),
            keyOf(view, view === "days" ? today : month),
        ].find(enabled) ?? cells.find((c) => !c.disabled && !c.muted)?.key;

    const focusTargetRef = useRef<HTMLElement | null>(null);
    useEffect(() => {
        if (focusRequest > 0) {
            focusTargetRef.current?.focus();
        }
    }, [focusRequest]);

    // What the grid shows, as its label and as an announcement when it changes within a view (the arrows, Page Up/Down,
    // or the arrow keys moving past its edge); a change of view is not announced, since focus moving into the new grid
    // reads its label. The announcement is a live region inside the calendar: it is a modal dialog, and a screen
    // reader may ignore one outside it (the root layout's `Announcer`).
    const caption =
        view === "days"
            ? month.toFormat("LLLL yyyy", en)
            : view === "months"
              ? String(month.year)
              : `${yearStart} to ${yearStart + yearsPerPage - 1}`;
    const shownBefore = useRef<{ view: CalendarView; caption: string }>(
        undefined
    );
    const [announcement, setAnnouncement] = useState("");
    useEffect(() => {
        const before = shownBefore.current;
        shownBefore.current = open ? { view, caption } : undefined;
        if (!open || before?.view !== view) {
            // emptied, so the same caption reached again later is still a change
            setAnnouncement("");
        } else if (before.caption !== caption) {
            setAnnouncement(caption);
        }
    }, [open, view, caption]);

    // what the header arrows do and whether they can, per view: a month, a year, or a page of years
    const firstShown =
        view === "years"
            ? yearRange[0]
            : view === "months"
              ? month.startOf("year")
              : month;
    const lastShown =
        view === "years"
            ? yearRange[yearsPerPage - 1].endOf("year")
            : view === "months"
              ? month.endOf("year")
              : month.endOf("month");
    const canGoBack = firstShown > first;
    const canGoForward = lastShown < last;
    const go = (direction: 1 | -1) => {
        if (view === "years") {
            setYearStart((y) => y + direction * yearsPerPage);
        } else {
            const step = view === "days" ? { months: 1 } : { years: 1 };
            setMonth((m) =>
                clampMonth(
                    direction === 1 ? m.plus(step) : m.minus(step),
                    first,
                    last
                )
            );
        }
    };
    const unit =
        view === "days" ? "month" : view === "months" ? "year" : "years";

    // A tap outside the calendar closes it. pointerdown, in the capture phase: a Dialog's card stops the click from
    // bubbling (so a press inside is not one on the scrim), and mobile Safari sends no click for a tap on a plain area,
    // so a click listener at the document never heard either. The calendar button is left to its own toggle.
    const popupRef = useRef<HTMLElement | null>(null);
    const gridRef = useRef<HTMLElement | null>(null);
    useEffect(() => {
        if (!open) {
            return;
        }
        function onPointerDown(event: Event): void {
            const target = event.target as Node | null;
            if (
                target &&
                (popupRef.current?.contains(target) || anchor?.contains(target))
            ) {
                return;
            }
            setOpen(false);
        }
        document.addEventListener("pointerdown", onPointerDown, true);
        return () =>
            document.removeEventListener("pointerdown", onPointerDown, true);
    }, [open, anchor]);

    // Escape closes the calendar, as VueDatePicker does, and only the calendar: react-native-web closes a dialog on
    // Escape's keyup at the document, so the keyup is taken first, in the capture phase, and goes no further. Focus
    // returns to the calendar button.
    useEffect(() => {
        if (!open) {
            return;
        }
        function onKeyup(event: KeyboardEvent): void {
            if (event.key !== "Escape") {
                return;
            }
            event.stopPropagation();
            setOpen(false);
            anchor?.focus();
        }
        globalThis.addEventListener("keyup", onKeyup, true);
        return () => globalThis.removeEventListener("keyup", onKeyup, true);
    }, [open, anchor]);

    // The keys, taken in the capture phase so nothing else acts on them first:
    // - in the grid, the arrows, Home/End and Page Up/Down move its tab stop (into the next month, year or page of
    //   years when they pass its edge, never past minDate or maxDate), and Enter or Space picks it;
    // - Tab past the calendar's last control (or Shift+Tab before its first) closes it and returns focus to the
    //   calendar button, as Escape does: the calendar renders at the end of the page or dialog, so the browser's next
    //   stop would be far from the field (VueDatePicker's tabOutClosesMenu).
    // Focus moved out any other way (a screen reader, a click on another field) also closes it.
    const keyState = useRef({ view, activeKey, cells, first, last });
    useLayoutEffect(() => {
        keyState.current = { view, activeKey, cells, first, last };
    });
    useEffect(() => {
        const popup = popupRef.current;
        if (!open || !popup) {
            return;
        }
        function onKeydown(event: KeyboardEvent): void {
            const active = document.activeElement;
            if (!active || !popup?.contains(active)) {
                return;
            }
            const grid = gridRef.current;
            const state = keyState.current;
            // the focused cell, which a click can make one that is not the tab stop (a disabled day)
            const focusedName =
                active.getAttribute("role") === "gridcell"
                    ? active.getAttribute("aria-label")
                    : null;
            const cell =
                state.cells.find((c) => c.name === focusedName) ??
                state.cells.find((c) => c.key === state.activeKey);
            if (grid?.contains(active) && cell) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    event.stopPropagation();
                    if (!cell.disabled) {
                        cell.onPress();
                    }
                    return;
                }
                const moved = keyboardMove(
                    state.view,
                    cell.date,
                    event.key,
                    event.shiftKey
                );
                if (moved) {
                    event.preventDefault();
                    event.stopPropagation();
                    const unitStart = (d: DateTime) =>
                        d.startOf(unitOf[state.view]);
                    const to = DateTime.min(
                        unitStart(state.last),
                        DateTime.max(unitStart(state.first), unitStart(moved))
                    );
                    setCursor(to);
                    if (state.view === "years") {
                        setYearStart(yearPageStart(to.year));
                    } else {
                        setMonth(
                            state.view === "days"
                                ? to.startOf("month")
                                : (m) =>
                                      clampMonth(
                                          m.set({ year: to.year }),
                                          state.first,
                                          state.last
                                      )
                        );
                    }
                    setFocusRequest((n) => n + 1);
                    return;
                }
            }
            if (event.key !== "Tab") {
                return;
            }
            const focusable = [
                ...popup.querySelectorAll<HTMLElement>(
                    '[tabindex]:not([tabindex="-1"])'
                ),
            ].filter((el) => el.getAttribute("aria-disabled") !== "true");
            if (!focusable.includes(active as HTMLElement)) {
                // a clicked cell that is not a tab stop (a disabled day): the browser's Tab could leave the calendar
                event.preventDefault();
                focusTargetRef.current?.focus();
                return;
            }
            const edge = event.shiftKey ? focusable[0] : focusable.at(-1);
            if (active === edge) {
                event.preventDefault();
                setOpen(false);
                anchor?.focus();
            }
        }
        function onFocusOut(event: FocusEvent): void {
            const next = event.relatedTarget as Node | null;
            if (next && !popup?.contains(next) && !anchor?.contains(next)) {
                setOpen(false);
            }
        }
        document.addEventListener("keydown", onKeydown, true);
        popup.addEventListener("focusout", onFocusOut);
        return () => {
            document.removeEventListener("keydown", onKeydown, true);
            popup.removeEventListener("focusout", onFocusOut);
        };
    }, [open, anchor]);

    // measured before the first paint, so a centred or flipped calendar does not jump once onLayout reports
    useLayoutEffect(() => {
        if (open && popupRef.current) {
            setPopupHeight(popupRef.current.offsetHeight);
        }
    }, [open, view]);

    const rect = open ? anchor?.getBoundingClientRect() : undefined;
    const popupWidth = 280;
    // On a phone it is centred in the window, as VueDatePicker's `centered`.
    const left = !rect
        ? 0
        : isMobile
          ? Math.max(8, (width - popupWidth) / 2)
          : Math.max(
                8,
                Math.min(rect.right - popupWidth, width - popupWidth - 8)
            );
    // below the field, or above it when the window has no room below (VueDatePicker flips the same way)
    const below = rect ? rect.bottom + 16 : 0;
    const top = !rect
        ? 0
        : isMobile
          ? Math.max(8, (height - popupHeight) / 2)
          : below + popupHeight > height - 8
            ? Math.max(8, rect.top - 16 - popupHeight)
            : below;

    const columns = view === "days" ? 7 : 3;

    return (
        <>
            <DateTextField
                {...props}
                calendar={
                    <Pressable
                        ref={(node) =>
                            setAnchor(node as unknown as HTMLElement | null)
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Open calendar"
                        aria-expanded={open}
                        {...({ "aria-haspopup": "dialog" } as object)}
                        onPress={() => {
                            const shown = clampMonth(
                                selected?.startOf("month") ?? month,
                                first,
                                last
                            );
                            setMonth(shown);
                            setYearStart(yearPageStart(shown.year));
                            if (!open) {
                                showView("days");
                            }
                            setOpen((v) => !v);
                        }}
                        className="w-11 h-11 items-center justify-center rounded-full hover:bg-surface-hover"
                    >
                        <Icon
                            name="calendar"
                            size={18}
                            color={colors["bc-black"]}
                        />
                    </Pressable>
                }
            />
            {open && rect
                ? createPortal(
                      <View
                          ref={(node) => {
                              popupRef.current =
                                  node as unknown as HTMLElement | null;
                          }}
                          testID="date-picker-menu"
                          onLayout={(e) =>
                              setPopupHeight(e.nativeEvent.layout.height)
                          }
                          role="dialog"
                          aria-modal
                          aria-label={
                              props.label
                                  ? `Choose ${props.label.toLowerCase()}`
                                  : "Choose date"
                          }
                          onStartShouldSetResponder={() => true}
                          {...({
                              onClick: (e: Event) => e.stopPropagation(),
                          } as object)}
                          className="bg-surface rounded border border-border-light shadow-lg p-2"
                          style={
                              {
                                  position: "fixed",
                                  top,
                                  left,
                                  width: popupWidth,
                                  zIndex: 2000,
                              } as object
                          }
                      >
                          <View className="flex-row items-center justify-between mb-2">
                              <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Previous ${unit}`}
                                  disabled={!canGoBack}
                                  onPress={() => go(-1)}
                                  className={cn(
                                      "w-8 h-8 items-center justify-center rounded hover:bg-surface-hover",
                                      !canGoBack && "opacity-40"
                                  )}
                              >
                                  <Icon
                                      name="chevron-left"
                                      size={12}
                                      color={colors["bc-black"]}
                                  />
                              </Pressable>
                              <View className="flex-row items-center">
                                  {view === "days" ? (
                                      <HeaderButton
                                          label={month.toFormat("LLLL", en)}
                                          hint="change month"
                                          onPress={() => showView("months")}
                                      />
                                  ) : null}
                                  {view === "years" ? (
                                      <AppText className="font-bold px-2">
                                          {`${yearStart}–${yearStart + yearsPerPage - 1}`}
                                      </AppText>
                                  ) : (
                                      <HeaderButton
                                          label={String(month.year)}
                                          hint="change year"
                                          onPress={() => {
                                              setYearStart(
                                                  yearPageStart(month.year)
                                              );
                                              showView("years");
                                          }}
                                      />
                                  )}
                              </View>
                              <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Next ${unit}`}
                                  disabled={!canGoForward}
                                  onPress={() => go(1)}
                                  className={cn(
                                      "w-8 h-8 items-center justify-center rounded hover:bg-surface-hover",
                                      !canGoForward && "opacity-40"
                                  )}
                              >
                                  <Icon
                                      name="chevron-right"
                                      size={12}
                                      color={colors["bc-black"]}
                                  />
                              </Pressable>
                          </View>
                          <View
                              ref={(node) => {
                                  gridRef.current =
                                      node as unknown as HTMLElement | null;
                              }}
                              testID={`date-picker-${view}`}
                              role="grid"
                              aria-label={caption}
                          >
                              {view === "days" ? (
                                  <View className="flex-row" role="row">
                                      {weekdays.map(([short, long]) => (
                                          <View
                                              key={short}
                                              className="flex-1"
                                              role="columnheader"
                                          >
                                              <AppText
                                                  variant="body-medium"
                                                  className="text-center text-bc-grey"
                                                  aria-hidden
                                              >
                                                  {short}
                                              </AppText>
                                              <VisuallyHidden>
                                                  {long}
                                              </VisuallyHidden>
                                          </View>
                                      ))}
                                  </View>
                              ) : null}
                              {rowsOf(cells, columns).map((row) => (
                                  <View
                                      key={row[0].key}
                                      className="flex-row"
                                      role="row"
                                  >
                                      {row.map((cell) => (
                                          <GridCell
                                              key={cell.key}
                                              cell={cell}
                                              tall={view !== "days"}
                                              isTabStop={cell.key === activeKey}
                                              registerFocus={
                                                  cell.key === activeKey
                                                      ? (node: unknown) => {
                                                            focusTargetRef.current =
                                                                node as HTMLElement | null;
                                                        }
                                                      : undefined
                                              }
                                          />
                                      ))}
                                  </View>
                              ))}
                          </View>
                          <LiveRegion
                              visuallyHidden
                              testID="date-picker-status"
                          >
                              <AppText>{announcement}</AppText>
                          </LiveRegion>
                      </View>,
                      // a transformed ancestor (react-native-web's ScrollView) would anchor and clip a fixed popup, so
                      // it renders at the modal's root, or the body outside a dialog
                      anchor?.closest('[aria-modal="true"]') ?? document.body
                  )
                : null}
        </>
    );
}

// The month or year in the calendar header: a button that opens that overlay, as in VueDatePicker. Its name starts
// with what it shows ("October, change month"), so a speech-input user can say what they see (WCAG 2.5.3).
function HeaderButton(props: {
    label: string;
    hint: string;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${props.label}, ${props.hint}`}
            onPress={props.onPress}
            className="px-2 h-8 justify-center rounded hover:bg-surface-hover"
        >
            <AppText className="font-bold">{props.label}</AppText>
        </Pressable>
    );
}

// One gridcell of the day, month or year grid. The selected cell is filled, and today ringed, in the primary colour:
// the focus colour VueDatePicker used gives white text 2.9:1 in the light theme (WCAG 1.4.3 asks 4.5:1), primary
// 12.6:1; in the dark theme the two are the same colour.
function GridCell({
    registerFocus,
    cell,
    tall,
    isTabStop,
}: {
    cell: Cell;
    tall: boolean;
    /** the grid's one tab stop (roving tabindex) */
    isTabStop: boolean;
    /** set on the tab stop, so it can be focused */
    registerFocus?: (node: unknown) => void;
}) {
    return (
        <Pressable
            ref={registerFocus}
            // react-native-web passes any role through; React Native's Role type has no gridcell
            role={"gridcell" as string as Role}
            tabIndex={isTabStop ? 0 : -1}
            aria-label={cell.name}
            aria-selected={cell.selected}
            aria-disabled={cell.disabled}
            {...(cell.today ? { "aria-current": "date" } : {})}
            disabled={cell.disabled}
            onPress={cell.onPress}
            className={cn(
                "flex-1 items-center justify-center rounded",
                tall ? "h-12" : "h-9",
                cell.selected ? "bg-primary" : "hover:bg-surface-hover",
                cell.today && !cell.selected && "border border-primary",
                cell.disabled && "opacity-40"
            )}
        >
            <AppText
                variant="body-medium"
                className={cn(
                    cell.selected
                        ? "text-on-primary"
                        : cell.muted && "text-bc-grey"
                )}
            >
                {cell.label}
            </AppText>
        </Pressable>
    );
}
