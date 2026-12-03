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
const { SecurityLevel, AuthenticationType } = LocalAuthentication;

describe("localAuth", () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });

    describe("getLocalAuthMethod", () => {
        it("reports Face ID on an iPhone with it", async () => {
            module_.getEnrolledLevelAsync.mockResolvedValue(
                SecurityLevel.BIOMETRIC_STRONG
            );
            module_.supportedAuthenticationTypesAsync.mockResolvedValue([
                AuthenticationType.FACIAL_RECOGNITION,
            ]);
            await expect(getLocalAuthMethod()).resolves.toBe("faceId");
        });

        it("reports Touch ID on an iPhone with a fingerprint sensor", async () => {
            module_.getEnrolledLevelAsync.mockResolvedValue(
                SecurityLevel.BIOMETRIC_STRONG
            );
            module_.supportedAuthenticationTypesAsync.mockResolvedValue([
                AuthenticationType.FINGERPRINT,
            ]);
            await expect(getLocalAuthMethod()).resolves.toBe("touchId");
        });
    });
});
