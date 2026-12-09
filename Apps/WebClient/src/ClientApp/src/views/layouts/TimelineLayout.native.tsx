import { Stack } from "expo-router";

import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { PageTitles } from "@/constants/pageTitles";
import { useTimelineStore } from "@/stores/timeline.store";
import { NoteDialog } from "@/views/private/timeline/NoteDialog";

/** An entry page opened by a link (or the app restarting on it) gets the timeline beneath it, so back leads somewhere. */
export const unstable_settings = { initialRouteName: "index" };

/** The titles of the stack's pages, by route name. */
const titles = { index: PageTitles.HealthRecords };

/**
 * Renders the Health Records tab as a stack. An entry opens over the timeline on its own page, which shows only an
 * unlabelled back button, like web's entry dialog on small screens.
 *
 * The note dialog is here, above both pages, not in the timeline page: a note's Edit is on its entry page, and iOS
 * doesn't present a modal from a page another covers (the dialog only showed once back on Health Records).
 */
export default function TimelineStackLayout() {
    const screenOptions = useNativeStackOptions({
        roots: ["index"],
        titles,
        withoutMenu: ["entry"],
    });
    // the entry page comes and goes without the animation when the window folds or unfolds
    const instant = useTimelineStore((s) => s.entryPageInstant);
    return (
        <>
            <Stack screenOptions={screenOptions}>
                <Stack.Screen
                    name="entry"
                    options={{
                        animation: instant ? "none" : "default",
                        headerBackButtonDisplayMode: "minimal",
                    }}
                />
            </Stack>
            <NoteDialog />
        </>
    );
}
