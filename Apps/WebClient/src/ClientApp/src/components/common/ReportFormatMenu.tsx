import { ReportFormatType } from "@/models/report";

import { HgMenu } from "./HgMenu";

const formats: { type: ReportFormatType; title: string }[] = [
    { type: ReportFormatType.PDF, title: "PDF" },
    { type: ReportFormatType.CSV, title: "CSV" },
    { type: ReportFormatType.XLSX, title: "Excel" },
];

interface Props {
    /** test id on the menu list */
    testID?: string;
    /** test id on each format's menu item */
    itemTestID?: (type: ReportFormatType) => string;
    onPick: (type: ReportFormatType) => void;
    /** the Download button; `onPress` opens the format menu */
    children: (onPress: () => void) => React.ReactNode;
}

/**
 * A Download button's report formats: PDF, CSV and Excel. Native: the file opens in the platform's viewer, or the save
 * sheet when there is none for its type (saveFile.native.ts).
 */
export function ReportFormatMenu({
    testID,
    itemTestID,
    onPick,
    children,
}: Props) {
    return (
        <HgMenu
            testID={testID}
            items={formats.map(({ type, title }) => ({
                title,
                testID: itemTestID?.(type),
                onPress: () => onPick(type),
            }))}
        >
            {children}
        </HgMenu>
    );
}
