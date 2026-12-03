import { createContext, useContext, useEffect, useRef } from "react";
import type { View } from "react-native";

/** Scrolls the page back to the top (window.scrollTo(0, 0) in the web client, e.g. on a timeline page change). */
export const ScrollToTopContext = createContext<() => void>(() => undefined);
export const useScrollToTop = () => useContext(ScrollToTopContext);

/** Brings a view inside the page's scroll view to the top, for a link within a document. */
export const ScrollToViewContext = createContext<
    (view: React.ComponentRef<typeof View>) => void
>(() => undefined);

export interface RecordPulls {
    /** Fetches the named data APIs of `person` now and records each one's time (`pullDatasets`). */
    datasets: (person: string, names: string[]) => Promise<void>;
    /** Every data API `person` has in the saved copy, apart from the dependents list (`pulledRecordNames`). */
    recordNames: (person: string) => string[];
    /** Fetches the dependents list and their loaded records again, and records each one's time (`pullDependents`). */
    dependents: (hdid: string) => Promise<void>;
}

/**
 * A page's pull to refresh. `pulls` is the saved copy's side of it (`firstRecordSync`), which only `PageScroll.native`
 * runs: the page starts it alongside its own fetches, so they share the requests in flight.
 */
export type RefreshHandler = (pulls: RecordPulls) => Promise<void>;

/** Lets the page inside a `PageScroll` (native) offer pull to refresh. */
export const PageRefreshContext = createContext<
    (handler: RefreshHandler | undefined) => void
>(() => undefined);

/** Turns on pull to refresh for the page while `handler` is set. Web has no pull gesture: `PageScroll.web` ignores it. */
export function usePageRefresh(handler: RefreshHandler | undefined) {
    const register = useContext(PageRefreshContext);
    const latest = useRef(handler);
    useEffect(() => {
        latest.current = handler;
    });
    const enabled = handler !== undefined;
    useEffect(() => {
        if (!enabled) {
            return;
        }
        register(async (pulls) => latest.current?.(pulls));
        return () => register(undefined);
    }, [enabled, register]);
}

/** Lets the page inside a `PageScroll` (native) say it is still fetching. */
export const PageRetrievingContext = createContext<(active: boolean) => void>(
    () => undefined
);

/** Shows the Retrieving pill while `active`. Web has its own toast: `PageScroll.web` ignores it. */
export function usePageRetrieving(active: boolean) {
    const setRetrieving = useContext(PageRetrievingContext);
    useEffect(() => {
        if (!active) {
            return;
        }
        setRetrieving(true);
        return () => setRetrieving(false);
    }, [active, setRetrieving]);
}
