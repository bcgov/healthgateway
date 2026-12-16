import { Platform } from "react-native";

import { describeError, logger } from "@/services/logger";

/** What the device can unlock with right now. "none": no passcode or biometrics are set up. */
export type LocalAuthMethod =
    "faceId" | "touchId" | "biometrics" | "passcode" | "none";

/**
 * Which method the system prompt will offer. Android does not say which biometric its prompt will use (fingerprint,
 * face, iris), so it reads "biometrics", as the old Android app did. Native only; lazy so a dev client built before
 * the module was added fails softly (AGENTS.md).
 */
export async function getLocalAuthMethod(): Promise<LocalAuthMethod> {
    try {
        const localAuth = await import("expo-local-authentication");
        const level = await localAuth.getEnrolledLevelAsync();
        if (level === localAuth.SecurityLevel.NONE) {
            return "none";
        }
        if (level === localAuth.SecurityLevel.SECRET) {
            return "passcode";
        }
        if (Platform.OS !== "ios") {
            return "biometrics";
        }
        const types = await localAuth.supportedAuthenticationTypesAsync();
        return types.includes(localAuth.AuthenticationType.FACIAL_RECOGNITION)
            ? "faceId"
            : "touchId";
    } catch (error) {
        logger.warn(
            `Local authentication unavailable: ${describeError(error)}`
        );
        return "none";
    }
}

/**
 * Whether the device has a screen lock (passcode, PIN or pattern). Unlike `getLocalAuthMethod`, a query that fails is not
 * taken as none: turning device security off on that answer deletes the login and the saved records.
 * @returns True or false when the device answered; undefined when it could not be asked.
 */
export async function hasScreenLock(): Promise<boolean | undefined> {
    try {
        const localAuth = await import("expo-local-authentication");
        return (
            (await localAuth.getEnrolledLevelAsync()) !==
            localAuth.SecurityLevel.NONE
        );
    } catch (error) {
        logger.warn(
            `Could not ask whether the device has a screen lock: ${describeError(error)}`
        );
        return undefined;
    }
}
