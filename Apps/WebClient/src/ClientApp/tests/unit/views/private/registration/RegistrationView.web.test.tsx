import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { services } from "@/services/container";
import { useAuthStore } from "@/stores/auth.store";
import { useConfigStore } from "@/stores/config.store";
import { useUserStore } from "@/stores/user.store";
import { resetRouter } from "@/test/expoRouterMock";
import {
    bcscUserInfo,
    configFixture,
    fakeAuth,
    resetStores,
} from "@/test/fixtures";
import { attrOf, render, screen, waitFor } from "@/test/ui";
import { RegistrationView } from "@/views/private/registration/RegistrationView";

const terms = {
    id: "tos-3",
    content: "<p>Terms</p>",
    effectiveDate: "2026-01-01",
};

describe("RegistrationView (RegistrationView.vue port)", () => {
    beforeEach(() => {
        services.initialize(configFixture, fakeAuth());
        resetRouter("/registration");
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        useAuthStore.setState({ isAuthenticated: true });
        useUserStore
            .getState()
            .setOidcUserInfo({ ...bcscUserInfo, email: "dr@example.test" });
        jest.spyOn(services.userProfile, "getTermsOfService").mockResolvedValue(
            terms
        );
        jest.spyOn(
            services.userProfile,
            "isPhoneNumberValid"
        ).mockResolvedValue(true);
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("names the contact fields for the screen reader and says what they collect", async () => {
        jest.spyOn(services.userProfile, "validateAge").mockResolvedValue(true);
        await render(<RegistrationView />);
        await waitFor(() =>
            expect(screen.getByTestId("registerButton")).toBeTruthy()
        );
        const email = screen.getByLabelText("Email address");
        const confirmation = screen.getByLabelText("Confirm email address");
        const phone = screen.getByLabelText("Phone number");
        expect(attrOf(email, "autocomplete")).toBe("email");
        expect(attrOf(confirmation, "autocomplete")).toBe("email");
        expect(attrOf(phone, "autocomplete")).toBe("tel");
    });
});
