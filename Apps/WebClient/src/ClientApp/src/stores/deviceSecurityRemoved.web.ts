/** Web: there is no device security to lose. */
export function deviceSecurityRemoved(
    _loginLost?: boolean,
    _settingRevision?: number
): Promise<void> {
    return Promise.resolve();
}

/** Web: there is no device security to lose. */
export function turnOffIfScreenLockRemoved(): Promise<void> {
    return Promise.resolve();
}
