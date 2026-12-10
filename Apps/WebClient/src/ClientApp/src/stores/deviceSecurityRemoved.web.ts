/** Web: there is no device security to lose. */
export function deviceSecurityRemoved(_loginLost?: boolean): Promise<void> {
    return Promise.resolve();
}

/** Web: there is no device security to lose. */
export function turnOffIfScreenLockRemoved(): Promise<boolean> {
    return Promise.resolve(false);
}
