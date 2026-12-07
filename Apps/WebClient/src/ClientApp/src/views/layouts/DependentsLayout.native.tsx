import { Stack } from "expo-router";

import { LazyTab } from "@/components/site/LazyTab";
import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { formatDependentName } from "@/models/dependent";
import { dependentsStackTitles } from "@/navigation/stackBack";
import { useDependentStore } from "@/stores/dependent.store";
import { useTimelineStore } from "@/stores/timeline.store";

/** Deep links into a dependent's timeline get the list beneath them, so back leads somewhere. */
export const unstable_settings = { initialRouteName: "index" };

/**
 * Renders the Dependents tab as a stack, so a dependent's timeline keeps the tab bar and the back gesture. An entry's
 * page shows only an unlabelled back button, like web's entry dialog on small screens.
 */
export default function DependentsStackLayout() {
    const screenOptions = useNativeStackOptions({
        roots: ["index"],
        titles: dependentsStackTitles,
        withoutMenu: ["[id]/entry"],
    });
    const dependents = useDependentStore((s) => s.dependents);
    // a dependent's entry comes and goes without the animation when the window folds or unfolds
    const instant = useTimelineStore((s) => s.entryPageInstant);
    return (
        <LazyTab>
            <Stack screenOptions={screenOptions}>
                <Stack.Screen
                    name="[id]/timeline"
                    options={({ route }) => {
                        const id = (route.params as { id?: string } | undefined)
                            ?.id;
                        const dependent = dependents.find(
                            (d) => d.ownerId === id
                        );
                        return {
                            title: formatDependentName(
                                dependent?.dependentInformation
                            ),
                        };
                    }}
                />
                <Stack.Screen
                    name="[id]/entry"
                    options={{
                        animation: instant ? "none" : "default",
                        headerBackButtonDisplayMode: "minimal",
                    }}
                />
            </Stack>
        </LazyTab>
    );
}
