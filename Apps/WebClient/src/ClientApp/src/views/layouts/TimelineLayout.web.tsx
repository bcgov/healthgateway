import { Slot } from "expo-router";

import { NoteDialog } from "@/views/private/timeline/NoteDialog";

// Web has no stack, so no initial route under the page opened (native: `TimelineLayout.native.tsx`)
export const unstable_settings = {};

/**
 * Web: a flat route under the shell; the folder only gives native its navigation bar. The note dialog is here, as on
 * native (`TimelineLayout.native.tsx`), rather than in the timeline page.
 */
export default function TimelineStackLayout() {
    return (
        <>
            <Slot />
            <NoteDialog />
        </>
    );
}
