import { services } from "@/services/container";
import { hasScreenLock } from "@/utils/localAuth";

import { useAppLockStore } from "./appLock.store";
import { useAuthStore, whenSealed } from "./auth.store";

/**
 * Native: the vault's key went with the device's screen lock, so device security is turned off without asking. A login
 * sealed with that key can never be read: it is ended on the device only, as Keycloak can't be told without its tokens.
 * @param loginLost Whether the login went with the key (defaults to whether one is still sealed).
 * @param settingRevision The setting the screen-lock check was made on. Given, a change since, or one still running, leaves
 * everything for the next check, as its answer may be out of date. A key known to be gone passes none.
 */
export async function deviceSecurityRemoved(
    loginLost?: boolean,
    settingRevision?: number
): Promise<void> {
    // a lock still taking the tokens out of memory decides whether the login went
    await whenSealed();
    const lock = useAppLockStore.getState();
    if (
        settingRevision !== undefined &&
        (!lock.enabled ||
            lock.switchingTo !== undefined ||
            lock.settingRevision !== settingRevision)
    ) {
        return;
    }
    const lost =
        loginLost ??
        (services.isInitialized && services.auth.isSealed?.() === true);
    if (lost) {
        useAppLockStore.setState({ beforeUnlock: undefined });
        if (services.isInitialized) {
            useAuthStore.getState().clearStorage();
        }
    }
    await useAppLockStore.getState().turnOffBySystem(lost, settingRevision);
}

/**
 * Native, at start-up and on return to the app: device security is on, but the device has no screen lock any more.
 */
export async function turnOffIfScreenLockRemoved(): Promise<void> {
    const { enabled, settingRevision } = useAppLockStore.getState();
    // only a device that answered "no screen lock": a failed question leaves everything as it is
    if (!enabled || (await hasScreenLock()) !== false) {
        return;
    }
    await deviceSecurityRemoved(undefined, settingRevision);
}
