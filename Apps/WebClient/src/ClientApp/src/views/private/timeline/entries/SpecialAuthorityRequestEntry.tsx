import { View } from "react-native";

import {
    AppText,
    BulletList,
    BulletListItem,
    DisplayField,
    ExternalLink,
} from "@/components/common";
import { EntryType, getEntryTypeDetails } from "@/constants/entryType";
import {
    Action,
    Destination,
    Origin,
    Text,
    TrackedExternalUrl,
    Type,
} from "@/constants/tracking";
import type { SpecialAuthorityRequestTimelineEntry } from "@/models/timeline/specialAuthorityRequestTimelineEntry";
import { services } from "@/services/container";
import { formatDate } from "@/utils/dateUtil";

import { TimelineEntryCard } from "../TimelineEntryCard";
import type { TimelineEntryProps } from "./entryProps";

function Field(props: React.ComponentProps<typeof DisplayField>) {
    return (
        <View className="py-3">
            <DisplayField nameClass="font-bold" {...props} />
        </View>
    );
}

const learnMoreLinks = [
    {
        before: "What is covered by ",
        linkText: "Special Authority",
        url: TrackedExternalUrl.SpecialAuthorityHelp,
        text: Text.SpecialAuthorityHelp,
        destination: Destination.SpecialAuthorityHelp,
        testID: "special-authority-link",
    },
    {
        before: "What help does ",
        linkText: "BC PharmaCare",
        after: " provide",
        url: TrackedExternalUrl.BcPharmaCareHelp,
        text: Text.BcPharmaCareHelp,
        destination: Destination.BcPharmaCareHelp,
        testID: "bc-pharmacare-link",
    },
    {
        before: "Register for ",
        linkText: "Fair PharmaCare",
        after: " to get help with prescription costs",
        url: TrackedExternalUrl.FairPharmaCareGuide,
        text: Text.FairPharmaCareGuide,
        destination: Destination.FairPharmaCareGuide,
        testID: "fair-pharmacare-link",
    },
];

/** DateTimeFormat.formatDateString */
const formatDateString = "yyyy-MM-dd";

/** Port of entry/SpecialAuthorityRequestTimelineComponent.vue */
export function SpecialAuthorityRequestEntry({
    entry: timelineEntry,
    commentsAreEnabled = false,
    isMobileDetails = false,
    testID,
}: TimelineEntryProps) {
    const entry = timelineEntry as SpecialAuthorityRequestTimelineEntry;
    return (
        <TimelineEntryCard
            testID={testID}
            entry={entry}
            entryIcon={
                getEntryTypeDetails(EntryType.SpecialAuthorityRequest)?.icon
            }
            iconClass="bg-primary"
            title={entry.drugName}
            subtitle={`Status: ${String(entry.requestStatus)}`}
            isMobileDetails={isMobileDetails}
            allowComment={commentsAreEnabled}
        >
            <View className="-my-3">
                <View className="py-3">
                    <AppText testID="special-authority-coverage-note">
                        Special Authority coverage starts on the effective date.
                        It is not retroactive.
                    </AppText>
                </View>
                <Field
                    testID="medicationPractitioner"
                    name="Prescriber Name"
                    value={entry.prescriberName}
                />
                <Field name="Reference Number" value={entry.referenceNumber} />
                <Field
                    name="Effective Date"
                    value={
                        entry.effectiveDate
                            ? formatDate(entry.effectiveDate, formatDateString)
                            : undefined
                    }
                />
                <Field
                    name="Expiry Date"
                    value={
                        entry.expiryDate
                            ? formatDate(entry.expiryDate, formatDateString)
                            : undefined
                    }
                />
                <View className="py-3">
                    <AppText className="font-bold">Learn more:</AppText>
                </View>
                <BulletList
                    className="pb-3"
                    testID="special-authority-learn-more"
                >
                    {learnMoreLinks.map((link) => (
                        <BulletListItem key={link.testID}>
                            {link.before}
                            <ExternalLink
                                href={link.url}
                                testID={link.testID}
                                onPress={() =>
                                    services.tracking.trackEvent({
                                        action: Action.ExternalLink,
                                        text: link.text,
                                        origin: Origin.Timeline,
                                        destination: link.destination,
                                        type: Type.SpecialAuthority,
                                        url: link.url,
                                    })
                                }
                            >
                                {link.linkText}
                            </ExternalLink>
                            {link.after}
                        </BulletListItem>
                    ))}
                </BulletList>
            </View>
        </TimelineEntryCard>
    );
}
