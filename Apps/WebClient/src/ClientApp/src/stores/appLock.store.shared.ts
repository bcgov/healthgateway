import type { VaultUnlock } from "@/services/vault.shared";

/**
 * What the lock does to the login, given by the auth side (`useAppLockLifecycle`), which this store can't import.
 * The tokens are sealed by the vault, like the saved records, and only in memory while the app is unlocked.
 */
export interface SessionLock {
    /** The lock went on: the login's tokens leave memory. */
    seal: () => Promise<void>;
    /** The prompt passed: the tokens come back. False keeps the lock on. */
    unseal: () => Promise<boolean>;
    /**
     * Device security turned on or off: the stored login moves to match. Rejects when it could not, keeping the old policy
     * unless `force`, when later saves match the new setting anyway.
     */
    setSealed: (sealed: boolean, force?: boolean) => Promise<void>;
}

/** The app lock's state and actions on every platform; on web nothing is ever enabled or locked. */
export interface AppLockState {
    /** The user opted in (device preference, kept across sign-outs). */
    enabled: boolean;
    /** Raised each time the setting changes: a decision taken before a change is out of date after it. */
    settingRevision: number;
    /** The lock screen covers the app. Never true on web. */
    locked: boolean;
    /** A system prompt is open; a second one would cancel it. */
    authenticating: boolean;
    /**
     * Where `enable` (true), `disable` or `turnOffBySystem` (false) is taking the setting, from the call until every step has
     * finished. Android: turning on after turning off waits seconds after the prompt while StrongBox makes the new key.
     */
    switchingTo?: boolean;
    /**
     * Device security was turned off without asking, as the device's screen lock was removed and the key went with it: the
     * notice is still to show. `loginLost`: the login was sealed with that key, so the user has to log in again.
     */
    turnedOffBySystem?: { loginLost: boolean };
    /**
     * Runs after the prompt passes and before the lock lifts: opening the sealed login, or the saved copy on a launch with
     * no working login. Resolving false keeps the lock on, and it runs again at the next unlock.
     */
    beforeUnlock?: () => Promise<boolean>;
    backgroundedAt?: number;
    hydrate: () => Promise<void>;
    /** Cold start: a saved session must be unlocked before the app shows. */
    lockOnLaunch: (signedIn: boolean) => void;
    appBackgrounded: (now: number) => void;
    /** `idleMs`: away this long or less does not ask again. */
    appActivated: (signedIn: boolean, now: number, idleMs: number) => void;
    /** Only the system prompt: what came of it. */
    authenticate: () => Promise<VaultUnlock>;
    /** Each of these asks for the system prompt and reports whether it passed. */
    unlock: () => Promise<boolean>;
    enable: () => Promise<boolean>;
    disable: () => Promise<boolean>;
    /** The idle timer ran out: the lock replaces the logout, keeping the tokens. */
    lock: () => void;
    clearLock: () => void;
    /** Reset App: forgets the opt-in without asking, as the user has confirmed and is signed out by now. */
    reset: () => Promise<void>;
    /**
     * The device's screen lock was removed: turns device security off without a prompt, which can't be shown any more.
     * A login still in memory is stored unsealed and the lock lifts; one that was sealed is the caller's to end.
     * `settingRevision`: the setting the decision was taken on (defaults to now). Changed by the time a change already
     * under way has finished, the user's own choice stands.
     */
    turnOffBySystem: (
        loginLost: boolean,
        settingRevision?: number
    ) => Promise<void>;
    /** The notice for `turnedOffBySystem` was shown. */
    clearTurnedOffNotice: () => void;
}

/** A launch's login, or its saved copy, opens after the lock's prompt: until then nobody is signed in. */
export const selectOpensOnUnlock = (state: AppLockState) =>
    state.beforeUnlock !== undefined;
