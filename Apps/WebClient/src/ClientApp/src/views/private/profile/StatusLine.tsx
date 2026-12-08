import { AppText } from "@/components/common";

/**
 * DisplayFieldComponent (horizontal) for "Status: Verified / Not Verified / Opted Out", inside the
 * `{prefix}Status` wrapper the web client gives its status block.
 */
export function StatusLine({
    verified,
    hasValue,
    testIDPrefix,
}: {
    verified: boolean;
    hasValue: boolean;
    testIDPrefix: string;
}) {
    const [text, cls, id] = verified
        ? ["Verified", "text-success", `${testIDPrefix}StatusVerified`]
        : !hasValue
          ? ["Opted Out", "text-bc-grey", `${testIDPrefix}StatusOptedOut`]
          : ["Not Verified", "text-error", `${testIDPrefix}StatusNotVerified`];
    return (
        <AppText className="mb-4" testID={`${testIDPrefix}Status`}>
            Status:{" "}
            <AppText className={cls} testID={id}>
                {text}
            </AppText>
        </AppText>
    );
}
