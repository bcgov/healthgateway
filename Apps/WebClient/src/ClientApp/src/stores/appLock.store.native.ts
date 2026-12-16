import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

import { describeError, logger } from "@/services/logger";
import { recordCache } from "@/services/recordCache";
import { vault } from "@/services/vault";

import type { AppLockState, SessionLock } from "./appLock.store.shared";

export {
    type AppLockState,
    selectOpensOnUnlock,
    type SessionLock,
} from "./appLock.store.shared";

const ENABLED_KEY = "hg.appLock.enabled";

let sessionLock: SessionLock | undefined;

/** Returns the way to take them back off. */
export function setSessionLock(hooks: SessionLock): () => void {
    sessionLock = hooks;
    return () => {
        if (sessionLock === hooks) {
            sessionLock = undefined;
        }
    };
}

let revision = 0;

/** Runs `work`, logging what could not be done instead of throwing. Resolves whether it worked. */
async function attempt(
    what: string,
    work: () => Promise<unknown>,
    level: "warn" | "error" = "warn"
): Promise<boolean> {
    try {
        await work();
        return true;
    } catch (error) {
        logger[level](`Could not ${what}: ${describeError(error)}`);
        return false;
    }
}

export const useAppLockStore = create<AppLockState>((set, get) => {
    /** One system prompt at a time, as a second would cancel the first: `busy` is the answer while one is open. */
    const exclusive = async <T>(busy: T, work: () => Promise<T>) => {
        if (get().authenticating) {
            return busy;
        }
        set({ authenticating: true });
        try {
            return await work();
        } finally {
            set({ authenticating: false });
        }
    };
    const prompt = async () => (await get().authenticate()) === "unlocked";
    // One change of the setting at a time, until its last step: otherwise turning off's key removal could run after turning
    // back on had already sealed the login with a new key.
    let running: Promise<unknown> | undefined;
    const run = <T>(to: boolean, work: () => Promise<T>): Promise<T> => {
        set({ switchingTo: to });
        const current = (async () => {
            try {
                return await work();
            } finally {
                running = undefined;
                set({ switchingTo: undefined });
            }
        })();
        running = current;
        return current;
    };
    // a tap while a change runs is refused, as the switch shows busy
    const switching = (to: boolean, work: () => Promise<boolean>) =>
        get().switchingTo === undefined
            ? run(to, work)
            : Promise.resolve(false);

    return {
        enabled: false,
        settingRevision: 0,
        locked: false,
        authenticating: false,
        switchingTo: undefined,
        turnedOffBySystem: undefined,
        beforeUnlock: undefined,
        backgroundedAt: undefined,

        hydrate: async () => {
            revision += 1;
            const started = revision;
            await attempt("read the app lock setting", async () => {
                const stored = await SecureStore.getItemAsync(ENABLED_KEY);
                // reset, or turned on or off, while this waited: this answer is out of date
                if (started === revision) {
                    set({ enabled: stored === "true" });
                }
            });
        },

        lockOnLaunch: (signedIn) => {
            const locked = signedIn && get().enabled;
            if (locked) {
                vault.lock();
            }
            set({ locked });
        },

        appBackgrounded: (now) => {
            set({ backgroundedAt: now });
        },

        appActivated: (signedIn, now, idleMs) => {
            const { backgroundedAt, enabled } = get();
            if (backgroundedAt === undefined) {
                return;
            }
            set({ backgroundedAt: undefined });
            if (!signedIn || !enabled) {
                return;
            }
            // Real elapsed time: the old app took minutes modulo 60, so 61 minutes away did not ask.
            // A clock moved backwards also locks, or setting the date back would skip the prompt.
            const away = now - backgroundedAt;
            if (away > idleMs || away < 0) {
                get().lock();
            }
        },

        authenticate: () => exclusive("cancelled", () => vault.unlock()),

        // Still authenticating while `beforeUnlock` runs: it may wait on the network, and a second prompt meanwhile
        // would run it twice. It stays set until done, so the lock isn't dropped for want of a login meanwhile.
        unlock: () =>
            exclusive(false, async () => {
                if ((await vault.unlock()) !== "unlocked") {
                    return false;
                }
                const { beforeUnlock } = get();
                // a lock that went on while the app was open: the login's tokens come back
                const opening = beforeUnlock ?? sessionLock?.unseal;
                if (opening && !(await opening())) {
                    return false;
                }
                // done, unless signing out meanwhile replaced it
                const done = get().beforeUnlock === beforeUnlock;
                set(
                    done
                        ? { locked: false, beforeUnlock: undefined }
                        : { locked: false }
                );
                return true;
            }),

        enable: () =>
            switching(true, async () => {
                revision += 1;
                if (!(await prompt())) {
                    return false;
                }
                const saved = await attempt("save the app lock setting", () =>
                    SecureStore.setItemAsync(ENABLED_KEY, "true", {
                        keychainAccessible:
                            SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
                    })
                );
                if (!saved) {
                    return false;
                }
                if (
                    !(await attempt("seal the login", async () =>
                        sessionLock?.setSealed(true)
                    ))
                ) {
                    // on without it would promise the login a protection it doesn't have
                    await attempt("remove the app lock setting", () =>
                        SecureStore.deleteItemAsync(ENABLED_KEY)
                    );
                    return false;
                }
                set((s) => ({
                    enabled: true,
                    settingRevision: s.settingRevision + 1,
                }));
                return true;
            }),

        // Asks first: otherwise anyone holding an unlocked phone could switch the lock off.
        disable: () =>
            switching(false, async () => {
                revision += 1;
                if (!(await prompt())) {
                    return false;
                }
                // before the key goes, or nothing could read the login after
                if (
                    !(await attempt("unseal the login", async () =>
                        sessionLock?.setSealed(false)
                    ))
                ) {
                    return false;
                }
                if (
                    !(await attempt("save the app lock setting", () =>
                        SecureStore.deleteItemAsync(ENABLED_KEY)
                    ))
                ) {
                    // still on: the login goes back under the key, or the setting would promise a protection it doesn't have
                    await attempt(
                        "seal the login again",
                        async () => sessionLock?.setSealed(true),
                        "error"
                    );
                    return false;
                }
                // off from here: the setting is gone and the login is unsealed, so what is left is only cleared away
                set((s) => ({
                    enabled: false,
                    settingRevision: s.settingRevision + 1,
                }));
                await attempt("remove the saved records", () =>
                    recordCache.remove()
                );
                // without the key, records that could not be removed can't be read either
                await attempt("remove the vault key", () => vault.destroy());
                return true;
            }),

        lock: () => {
            vault.lock();
            set({ locked: true });
            void sessionLock?.seal();
        },

        clearLock: () => {
            set({ locked: false });
        },

        turnOffBySystem: async (
            loginLost,
            settingRevision = get().settingRevision
        ) => {
            // a change already under way finishes first, so its key removal or new seal can't land after this
            while (running) {
                await running.catch(() => undefined);
            }
            // turned off by the user meanwhile, or on again with a new key: their own choice stands
            if (!get().enabled || get().settingRevision !== settingRevision) {
                return;
            }
            await run(false, async () => {
                revision += 1;
                set((s) => ({
                    enabled: false,
                    settingRevision: s.settingRevision + 1,
                }));
                await attempt("remove the app lock setting", () =>
                    SecureStore.deleteItemAsync(ENABLED_KEY)
                );
                // a login still in memory: sealing it at the lock failed without the key, so it stays and is stored unsealed
                await attempt("store the login unsealed", async () =>
                    sessionLock?.setSealed(false, true)
                );
                await attempt("remove the saved records", () =>
                    recordCache.remove()
                );
                await attempt("remove the vault key", () => vault.destroy());
                if (!loginLost && get().locked) {
                    // as unlocking would: the tokens go back to work, with no prompt left to ask for
                    await attempt("reopen the login", async () =>
                        sessionLock?.unseal()
                    );
                    set({ locked: false, beforeUnlock: undefined });
                }
                set({ turnedOffBySystem: { loginLost } });
            });
        },

        clearTurnedOffNotice: () => {
            set({ turnedOffBySystem: undefined });
        },

        reset: async () => {
            revision += 1;
            set((s) => ({
                settingRevision: s.settingRevision + 1,
                enabled: false,
                locked: false,
                backgroundedAt: undefined,
                beforeUnlock: undefined,
            }));
            await recordCache.remove();
            await vault.destroy();
            // signed out by now: only the next login is stored unsealed
            await attempt("store the next login unsealed", async () =>
                sessionLock?.setSealed(false)
            );
            await attempt("remove the app lock setting", () =>
                SecureStore.deleteItemAsync(ENABLED_KEY)
            );
        },
    };
});
