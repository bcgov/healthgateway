/**
 * What came of the vault's unlock prompt (`vault.native.ts`). "cancelled": the prompt was turned down or failed.
 * "keyGone": the device has no security set up any more, and the key went with it. "unavailable": anything else, which
 * may pass at the next try, and always on web, which has no vault.
 */
export type VaultUnlock = "unlocked" | "cancelled" | "unavailable" | "keyGone";
