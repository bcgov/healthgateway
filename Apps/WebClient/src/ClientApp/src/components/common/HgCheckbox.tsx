import { useId } from "react";
import { Platform, Pressable, View } from "react-native";

import { useThemeColors } from "@/hooks/useTheme";
import { spaceToggleProps } from "@/utils/spaceToggle";

import { AppText } from "./AppText";
import { Icon } from "./Icon";
import { LiveRegion } from "./LiveRegion";

interface Props {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    /** the #label slot: richer content than `label`, which stays the accessible name */
    labelContent?: React.ReactNode;
    /** `checkbox-top`: the box aligned with the first line of a long label */
    alignTop?: boolean;
    disabled?: boolean;
    errorMessages?: string[];
    testID?: string;
    className?: string;
}

/**
 * Port of v-checkbox (color primary) with Vuetify's 40px row and error messages below.
 */
export function HgCheckbox({
    checked,
    onChange,
    label,
    labelContent,
    alignTop = false,
    disabled,
    errorMessages = [],
    testID,
    className = "",
}: Props) {
    const colors = useThemeColors();
    const errorsId = `${useId()}-errors`;
    const hasError = errorMessages.length > 0;
    return (
        <View className={className}>
            <Pressable
                testID={testID}
                accessibilityRole="checkbox"
                aria-checked={checked}
                aria-disabled={!!disabled}
                accessibilityLabel={label}
                // the error messages describe the box (web) or follow its name (native)
                accessibilityHint={
                    hasError ? errorMessages.join(". ") : undefined
                }
                {...(Platform.OS === "web" && hasError
                    ? ({
                          "aria-invalid": true,
                          "aria-describedby": errorsId,
                      } as object)
                    : {})}
                disabled={disabled}
                onPress={() => onChange(!checked)}
                {...spaceToggleProps(() => onChange(!checked), disabled)}
                className={`flex-row min-h-[40px] ${alignTop ? "items-start" : "items-center"} ${disabled ? "opacity-50" : ""}`}
            >
                <View className="w-10 items-center">
                    <Icon
                        name={checked ? "square-check" : "square"}
                        solid={checked}
                        size={22}
                        color={checked ? colors.primary : colors["bc-grey"]}
                    />
                </View>
                <View className="flex-1">
                    {labelContent ?? <AppText>{label}</AppText>}
                </View>
            </Pressable>
            {hasError ? (
                <LiveRegion politeness="polite" nativeID={errorsId}>
                    {errorMessages.map((m) => (
                        <AppText
                            key={m}
                            variant="body-medium"
                            className="text-error ml-10"
                        >
                            {m}
                        </AppText>
                    ))}
                </LiveRegion>
            ) : null}
        </View>
    );
}
