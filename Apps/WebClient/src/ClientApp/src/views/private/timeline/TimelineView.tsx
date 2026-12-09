import { View } from "react-native";

import { HgButton, PageTitle } from "@/components/common";
import { Breadcrumb } from "@/components/site/Breadcrumb";
import { EntryType, entryTypes as allEntryTypes } from "@/constants/entryType";
import { PageTitles } from "@/constants/pageTitles";
import { Path } from "@/constants/path";
import { Action, Text, Type } from "@/constants/tracking";
import { services } from "@/services/container";
import { selectWebConfig, useConfigStore } from "@/stores/config.store";
import {
    selectNotesAreLoading,
    useNoteDialogStore,
    useNoteStore,
} from "@/stores/note.store";
import { useUserStore } from "@/stores/user.store";
import { ConfigUtil } from "@/utils/configUtil";

import { Timeline } from "./Timeline";

/**
 * Port of UserTimelineView.vue. Its note dialog is in the Health Records layout (`app/(tabs)/timeline/_layout*.tsx`), so
 * a note's entry page can open it too.
 */
export function TimelineView() {
    const hdid = useUserStore((s) => s.user.hdid);
    const commentsAreEnabled = useConfigStore(
        (s) =>
            selectWebConfig(s)?.featureToggleConfiguration.timeline.comment ??
            false
    );
    // re-evaluated when the configuration changes
    useConfigStore((s) => s.config);
    const notesAreLoading = useNoteStore(selectNotesAreLoading);
    const openNoteDialog = useNoteDialogStore((s) => s.openDialog);
    const notesAreEnabled = ConfigUtil.isDatasetEnabled(EntryType.Note);
    const entryTypes = allEntryTypes
        .filter((d) => ConfigUtil.isDatasetEnabled(d.type))
        .map((d) => d.type);

    return (
        <View>
            <Breadcrumb
                items={[
                    {
                        text: PageTitles.HealthRecords,
                        to: Path.Timeline,
                        active: true,
                        testId: "breadcrumb-timeline",
                    },
                ]}
            />
            <PageTitle
                testID="timeline-page-title"
                title={PageTitles.HealthRecords}
            />
            <Timeline
                hdid={hdid}
                entryTypes={entryTypes}
                commentsAreEnabled={commentsAreEnabled}
                refreshable
                filterBarAction={
                    notesAreEnabled && !notesAreLoading ? (
                        <HgButton
                            testID="addNoteBtn"
                            variant="secondary"
                            icon="pen-to-square"
                            text="Add a Note"
                            onPress={() => {
                                services.tracking.trackEvent({
                                    action: Action.ButtonClick,
                                    text: Text.AddNote,
                                    type: Type.Notes,
                                });
                                openNoteDialog();
                            }}
                        />
                    ) : undefined
                }
            />
        </View>
    );
}
