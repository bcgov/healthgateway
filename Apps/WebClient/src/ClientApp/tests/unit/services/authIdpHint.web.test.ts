import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import Keycloak from "keycloak-js";

import { createAuthService } from "@/services/auth/authService.impl";

const mockLogin = jest.fn<(options: unknown) => Promise<void>>();

jest.mock("keycloak-js", () => ({
    __esModule: true,
    default: jest.fn(() => ({
        login: mockLogin,
        authenticated: false,
    })),
}));

const oidc = {
    authority: "https://sso.test/auth/realms/hg",
    clientId: "hg",
    scope: "openid",
    callbacks: {
        Logon: "https://web.test/loginCallback",
        Logout: "https://web.test/logoutComplete",
    },
};

describe("kc_idp_hint", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("sends the provider's hint", async () => {
        await createAuthService(oidc as never)
            .signIn("/home", "bcsc")
            .catch(() => undefined);
        expect(Keycloak).toHaveBeenCalled();
        expect(mockLogin).toHaveBeenCalledWith(
            expect.objectContaining({ idpHint: "bcsc" })
        );
    });
});
