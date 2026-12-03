import type { RecordPulls } from "@/components/site/PageScrollContext";

/** Web has no pull to refresh, so a pull never runs (native: `usePagePull.native.ts`). */
export function usePagePull(
    _refresh: (pulls: RecordPulls) => Promise<unknown>
): boolean {
    return false;
}
