import { useId, useRef } from "react";

import { useThemeColors } from "@/hooks/useTheme";
import { cn } from "@/utils/cn";

import { AppText } from "./AppText";
import { tabBackgroundClass, type TabsProps } from "./HgTabs.shared";

export { type HgTab, HgTabPanel } from "./HgTabs.shared";

/**
 * Renders v-tabs as real `<button role="tab">` elements in a `tablist`, which Cypress relies on (`be.disabled`,
 * `cy.contains("button", …)`). The selected tab is the one tab stop, and Left / Right move to and select the
 * neighbouring tab (the WAI-ARIA tabs pattern). The backgrounds use the same classes as native; the box metrics and
 * the underline are inline styles from the theme tokens.
 */
export function HgTabs({
    tabs,
    value,
    onChange,
    selectedSurface = false,
    className,
}: TabsProps) {
    const id = useId();
    const colors = useThemeColors();
    const buttons = useRef(new Map<number, HTMLButtonElement | null>());
    const select = (tab: TabsProps["tabs"][number]) => {
        tab.onPress?.();
        onChange(tab.value);
    };
    const move = (from: number, step: 1 | -1) => {
        const enabled = tabs.filter((t) => !t.disabled);
        const at = enabled.findIndex((t) => t.value === from);
        const next = enabled[(at + step + enabled.length) % enabled.length];
        if (!next) {
            return;
        }
        select(next);
        buttons.current.get(next.value)?.focus();
    };
    return (
        <div
            role="tablist"
            className={className}
            style={{ display: "flex", flexDirection: "row", overflowX: "auto" }}
        >
            {tabs.map((tab) => {
                const selected = tab.value === value;
                return (
                    <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        className={cn(
                            "hg-focus-inset",
                            tabBackgroundClass(
                                selected,
                                selectedSurface,
                                tab.disabled
                            )
                        )}
                        id={tab.nativeID ?? `${id}-tab-${tab.value}`}
                        data-testid={tab.testID}
                        aria-selected={selected}
                        aria-controls={tab.panelID}
                        aria-disabled={!!tab.disabled}
                        disabled={tab.disabled}
                        tabIndex={selected ? 0 : -1}
                        ref={(node) => {
                            buttons.current.set(tab.value, node);
                        }}
                        onClick={() => select(tab)}
                        onKeyDown={(event) => {
                            if (event.key === "ArrowRight") {
                                event.preventDefault();
                                move(tab.value, 1);
                            } else if (event.key === "ArrowLeft") {
                                event.preventDefault();
                                move(tab.value, -1);
                            }
                        }}
                        // v-tab: 48px tall, 90px wide at least, 16px sides, the selected one underlined 2px in primary
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            minHeight: 48,
                            minWidth: 90,
                            padding: "0 16px",
                            margin: 0,
                            font: "inherit",
                            borderStyle: "solid",
                            borderWidth: 0,
                            borderBottomWidth: 2,
                            borderBottomColor: selected
                                ? colors.primary
                                : "transparent",
                            opacity: tab.disabled ? 0.5 : 1,
                            cursor: tab.disabled ? "default" : "pointer",
                        }}
                    >
                        <AppText
                            className={cn(
                                "font-sans text-[14px] leading-5 tracking-[0.1px]",
                                selected ? "text-primary" : "text-bc-black"
                            )}
                        >
                            {tab.title}
                        </AppText>
                    </button>
                );
            })}
        </div>
    );
}
