import type { SessionStatus } from "./connectivity.store";

/** Web: there is no saved copy to open at launch, so a launch never waits on the lock for one. */
export function prepareLocalSession(): boolean {
    return false;
}

/** Web: there is no saved copy to open. */
export function openLocalSession(): Promise<boolean> {
    return Promise.resolve(false);
}

/** Web: there is no saved copy to open, so this is only reached on native. */
export function restoreLocalSession(
    _hdid: string,
    _status: Exclude<SessionStatus, "live">
): Promise<void> {
    return Promise.resolve();
}
