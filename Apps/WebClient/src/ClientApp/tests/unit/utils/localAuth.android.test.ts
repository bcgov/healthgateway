import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import * as LocalAuthentication from "expo-local-authentication";

import { getLocalAuthMethod } from "@/utils/localAuth";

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
        it.each([
            ["fingerprint", SecurityLevel.BIOMETRIC_STRONG],
            ["camera face unlock", SecurityLevel.BIOMETRIC_WEAK],
        ])("reports biometrics for %s", async (_name, level) => {
            module_.getEnrolledLevelAsync.mockResolvedValue(level);
            await expect(getLocalAuthMethod()).resolves.toBe("biometrics");
        });
    });
});
