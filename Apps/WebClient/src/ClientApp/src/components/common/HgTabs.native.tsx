import { Pressable, ScrollView } from "react-native";

import { cn } from "@/utils/cn";

import { AppText } from "./AppText";
import { tabBackgroundClass, type TabsProps } from "./HgTabs.shared";

export { type HgTab, HgTabPanel } from "./HgTabs.shared";

/** Renders v-tabs (primary colour, sentence-case labels, 48px) as a scrolling row with the selected tab underlined. */
export function HgTabs({
    tabs,
    value,
    onChange,
    selectedSurface = false,
    className,
}: TabsProps) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className={cn("grow-0", className)}
            accessibilityRole="tablist"
        >
            {tabs.map((tab) => {
                const selected = tab.value === value;
                return (
                    <Pressable
                        key={tab.value}
                        testID={tab.testID}
                        nativeID={tab.nativeID}
                        accessibilityRole="tab"
                        aria-selected={selected}
                        aria-disabled={!!tab.disabled}
                        disabled={tab.disabled}
                        onPress={() => {
                            tab.onPress?.();
                            onChange(tab.value);
                        }}
                        className={cn(
                            "min-h-[48px] min-w-[90px] px-4 items-center justify-center border-b-2",
                            selected ? "border-primary" : "border-transparent",
                            tabBackgroundClass(
                                selected,
                                selectedSurface,
                                tab.disabled
                            ),
                            tab.disabled && "opacity-50"
                        )}
                    >
                        <AppText
                            className={cn(
                                "font-sans text-[14px] leading-5 tracking-[0.1px]",
                                selected ? "text-primary" : "text-bc-black"
                            )}
                        >
                            {tab.title}
                        </AppText>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}
