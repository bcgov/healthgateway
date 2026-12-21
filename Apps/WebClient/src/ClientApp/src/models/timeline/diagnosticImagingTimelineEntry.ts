import { EntryType } from "@/constants/entryType";
import type { DiagnosticImagingExam } from "@/models/patientData";
import { fromIsoDate } from "@/utils/dateUtil";

import { NOT_AVAILABLE, TimelineEntry } from "./timelineEntry";

/** Port of models/timeline/diagnosticImagingTimelineEntry.ts */
export class DiagnosticImagingTimelineEntry extends TimelineEntry {
    public title: string;
    public procedureDescription: string;
    public bodyPart: string;
    public modality: string;
    public organization: string;
    public healthAuthority: string;
    public examStatus: string;
    public fileId: string | undefined;
    public examDate: string;

    public constructor(model: DiagnosticImagingExam) {
        super(
            model.id ?? `diagnosticImaging-${model.examDate}`,
            EntryType.DiagnosticImaging,
            fromIsoDate(model.examDate)
        );
        this.title = model.modality || NOT_AVAILABLE;
        if (model.isUpdated) {
            this.title = `${this.title} - Recently Updated`;
        }
        this.procedureDescription = model.procedureDescription || NOT_AVAILABLE;
        this.bodyPart = model.bodyPart || NOT_AVAILABLE;
        this.modality = model.modality || NOT_AVAILABLE;
        this.organization = model.organization || NOT_AVAILABLE;
        this.healthAuthority = model.healthAuthority || NOT_AVAILABLE;
        this.examStatus = model.examStatus || NOT_AVAILABLE;
        this.fileId = model.fileId;
        this.examDate = model.examDate;
    }

    protected containsText(keyword: string): boolean {
        return [
            this.procedureDescription,
            this.bodyPart,
            this.modality,
            this.organization,
            this.healthAuthority,
        ]
            .join(" ")
            .toUpperCase()
            .includes(keyword.toUpperCase());
    }
}
