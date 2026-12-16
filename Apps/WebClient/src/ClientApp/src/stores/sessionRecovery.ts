import { isSessionEnded } from "@/models/errors";
import { classifyAuthFailure } from "@/services/auth/authFailure";
import { services } from "@/services/container";
import { describeError, logger } from "@/services/logger";
import { sessionGeneration } from "@/services/sessionFence";

import { useAppLockStore } from "./appLock.store";
import { isSessionSealed, useAuthStore } from "./auth.store";
import { getConfigUrl, useConfigStore } from "./config.store";
import { useConnectivityStore } from "./connectivity.store";
import { markTimelineDatasetsStale } from "./refreshDatasets";
import { useUserStore } from "./user.store";

/** Back online, or Health Gateway is back: a login that was on hold works again, or turns out to have expired. */
export async function recoverSession(): Promise<void> {
    const session = sessionGeneration();
    const ended = () => session !== sessionGeneration();
    const connectivity = useConnectivityStore.getState();
    const hdid = useUserStore.getState().user.hdid;
    // locked: the tokens are sealed, and unlocking calls this again
    if (isSessionSealed()) {
        return;
    }
    if (connectivity.sessionStatus === "expired") {
        return;
    }
    if (connectivity.sessionStatus === "offline") {
        try {
            const refreshed = await services.auth.refreshToken(true);
            if (ended()) {
                return;
            }
            const details = services.auth.getOidcTokenDetails();
            if (!refreshed || !details || details.expired) {
                connectivity.setSessionStatus("expired", connectivity.savedAt);
                return;
            }
            useAuthStore.getState().handleSuccessfulAuthentication(details);
            const info = await services.auth.getOidcUserInfo();
            if (ended()) {
                return;
            }
            useUserStore.getState().setOidcUserInfo(info);
            await useUserStore.getState().retrieveEssentialData();
            if (ended()) {
                return;
            }
        } catch (error) {
            if (ended() || isSessionEnded(error)) {
                return;
            }
            if (classifyAuthFailure(error) === "connection") {
                logger.debug("Still cannot reach login");
                useConnectivityStore.getState().setServiceUnavailable(true);
            } else {
                connectivity.setSessionStatus("expired", connectivity.savedAt);
            }
            return;
        }
    }
    // Device security: the saved copy stays until it is old enough (firstRecordSync) or refreshed by hand
    if (useAppLockStore.getState().enabled) {
        return;
    }
    if (hdid) {
        markTimelineDatasetsStale(hdid);
    }
    useConnectivityStore.getState().requestSync();
}

/** Any answer at all, even a refusal, means the service is up. Skips the HTTP client, which fails at once while on hold. */
export async function probeService(): Promise<void> {
    const url =
        useConfigStore.getState().config?.serviceEndpoints?.["Patient"] ??
        getConfigUrl();
    try {
        await fetch(url);
        useConnectivityStore.getState().setServiceUnavailable(false);
    } catch (error) {
        logger.debug(
            `Health Gateway still unreachable: ${describeError(error)}`
        );
    }
}
