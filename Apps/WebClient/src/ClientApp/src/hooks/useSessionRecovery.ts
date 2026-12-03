import { useEffect, useRef } from "react";

import {
    selectIsUnreachable,
    useConnectivityStore,
} from "@/stores/connectivity.store";
import { probeService, recoverSession } from "@/stores/sessionRecovery";

/** How often to check whether Health Gateway is back. */
const SERVICE_PROBE_INTERVAL_MS = 30000;

/**
 * Root layout: once the connection or Health Gateway is back, a login that was on hold works again or turns out to have
 * expired; while Health Gateway is down, asks it now and then whether it is back.
 */
export function useSessionRecovery() {
    const isOnline = useConnectivityStore((s) => s.isOnline);
    const unreachable = useConnectivityStore(selectIsUnreachable);
    const wasUnreachable = useRef(unreachable);
    useEffect(() => {
        const back = !unreachable && wasUnreachable.current;
        wasUnreachable.current = unreachable;
        if (back) {
            void recoverSession();
        }
    }, [unreachable]);

    // Nothing else may call the service while it is down, so ask it now and then
    const serviceUnavailable = useConnectivityStore(
        (s) => s.serviceUnavailable
    );
    useEffect(() => {
        if (!serviceUnavailable || !isOnline) {
            return;
        }
        const timer = setInterval(
            () => void probeService(),
            SERVICE_PROBE_INTERVAL_MS
        );
        return () => clearInterval(timer);
    }, [serviceUnavailable, isOnline]);
}
