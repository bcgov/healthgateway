import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import * as LocalAuthentication from "expo-local-authentication";

import { getLocalAuthMethod, hasScreenLock } from "@/utils/localAuth";

jest.mock("expo-local-authentication", () => ({
    SecurityLevel: {
        NONE: 0,
        SECRET: 1,
        BIOMETRIC_WEAK: 2,
        BIOMETRIC_STRONG: 3,
    },
    AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
    getEnrolledLevelAsync: jest.fn(),
    supportedAuthenticationTypesAsync: jest.fn(),
}));

const module_ = jest.mocked(LocalAuthentication);
const { SecurityLevel } = LocalAuthentication;

describe("localAuth", () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });

    describe("getLocalAuthMethod", () => {
        it("reports a passcode-only device", async () => {
            module_.getEnrolledLevelAsync.mockResolvedValue(
                SecurityLevel.SECRET
            );
            await expect(getLocalAuthMethod()).resolves.toBe("passcode");
        });

        it("reports a device with nothing set up", async () => {
            module_.getEnrolledLevelAsync.mockResolvedValue(SecurityLevel.NONE);
            await expect(getLocalAuthMethod()).resolves.toBe("none");
        });

        it("reports nothing when the native module is missing", async () => {
            module_.getEnrolledLevelAsync.mockRejectedValue(
                new Error("no native module")
            );
            await expect(getLocalAuthMethod()).resolves.toBe("none");
        });
    });

    describe("hasScreenLock", () => {
        it("says no only when the device answers that nothing is set up", async () => {
            module_.getEnrolledLevelAsync.mockResolvedValue(SecurityLevel.NONE);
            await expect(hasScreenLock()).resolves.toBe(false);
        });

        it.each([
            ["a passcode", SecurityLevel.SECRET],
            ["weak biometrics", SecurityLevel.BIOMETRIC_WEAK],
            ["strong biometrics", SecurityLevel.BIOMETRIC_STRONG],
        ])("says yes with %s", async (_name, level) => {
            module_.getEnrolledLevelAsync.mockResolvedValue(level);
            await expect(hasScreenLock()).resolves.toBe(true);
        });

        // a "no" here deletes the login and the saved records, so a failure must not read as one
        it("does not know when the device could not be asked", async () => {
            module_.getEnrolledLevelAsync.mockRejectedValue(
                new Error("no native module")
            );
            await expect(hasScreenLock()).resolves.toBeUndefined();
        });
    });
});
