import { create } from "zustand";

import type { AppLockState, SessionLock } from "./appLock.store.shared";

export {
    type AppLockState,
    selectOpensOnUnlock,
    type SessionLock,
} from "./appLock.store.shared";

/** Web has no app lock: nothing to seal. Returns the way to take them back off. */
export function setSessionLock(_hooks: SessionLock): () => void {
    return () => undefined;
}

/** Web: device security is native only, so the app is never locked and every prompt is unavailable. */
export const useAppLockStore = create<AppLockState>(() => ({
    enabled: false,
    settingRevision: 0,
    locked: false,
    authenticating: false,
    switchingTo: undefined,
    turnedOffBySystem: undefined,
    beforeUnlock: undefined,
    backgroundedAt: undefined,
    hydrate: () => Promise.resolve(),
    lockOnLaunch: () => undefined,
    appBackgrounded: () => undefined,
    appActivated: () => undefined,
    authenticate: () => Promise.resolve("unavailable"),
    unlock: () => Promise.resolve(false),
    enable: () => Promise.resolve(false),
    disable: () => Promise.resolve(false),
    lock: () => undefined,
    clearLock: () => undefined,
    reset: () => Promise.resolve(),
    turnOffBySystem: () => Promise.resolve(),
    clearTurnedOffNotice: () => undefined,
}));
