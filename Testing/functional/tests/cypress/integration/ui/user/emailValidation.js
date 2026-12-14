import {
    configureFakeSettings,
    fakeLogin,
    useFakeEnvironment,
} from "../../../support/functions/fakeEnvironment";
import { setupStandardFixtures } from "../../../support/functions/intercept";

// Runs against the SPA alone: fixture configuration, fake Keycloak, every API call stubbed.
useFakeEnvironment();

// The route is /ValidateEmail, the spelling the verification email sends. These tests visit /validateEmail on purpose:
// the wrong case checks that routes match in any letter case. The app redirects to /ValidateEmail.
describe("User Email Verification", () => {
    beforeEach(() => {
        const baseUrl =
            "**/UserProfile/P6FFO433A5WPMVTGM7T4ZVWBKCSVNAYGTWTU3J2LWMGUMERKI72A";
        cy.intercept("GET", `${baseUrl}/email/validate/valid?api-version=2.0`, {
            body: true,
        });
        cy.intercept(
            "GET",
            `${baseUrl}/email/validate/invalid?api-version=2.0`,
            {
                statusCode: 409,
            }
        );
        cy.intercept(
            "GET",
            `${baseUrl}/email/validate/expired?api-version=2.0`,
            {
                body: false,
            }
        );
        configureFakeSettings({});
    });

    it("Check verified email invite", () => {
        setupStandardFixtures();
        fakeLogin("/validateEmail/valid", {
            expectedPath: "/ValidateEmail/valid",
        });

        cy.get("[data-testid=verifyingInvite]").should("not.exist");
        cy.get("[data-testid=verifiedInvite]")
            .should("be.visible")
            .within(() => {
                cy.contains("Your email address has been verified.");
                cy.contains("Health Gateway may now send you notifications.");
                cy.contains("You can change your preferences");

                cy.get("[data-testid=verified-profile-page-link]")
                    .should("exist")
                    .and("have.attr", "href")
                    .and("include", "/profile");
            });
        cy.get("[data-testid=continueButton]").click();
        cy.url().should("include", "/home");
    });

    it("Check already verified email invite", () => {
        setupStandardFixtures();

        fakeLogin("/validateEmail/invalid", {
            expectedPath: "/ValidateEmail/invalid",
        });
        cy.get("[data-testid=verifyingInvite]").should("not.exist");
        cy.get("[data-testid=alreadyVerifiedInvite]").should("be.visible");
        cy.get("[data-testid=continueButton]")
            .should("be.visible")
            .and("not.be.disabled")
            .click();
        cy.location("pathname").should("eq", "/home");
    });

    it("Check expired email invite", () => {
        setupStandardFixtures();

        fakeLogin("/validateEmail/expired", {
            expectedPath: "/ValidateEmail/expired",
        });
        cy.get("[data-testid=verifyingInvite]").should("not.exist");
        cy.get("[data-testid=expiredInvite]").should("be.visible");
        cy.get("[data-testid=continueButton]").click();
        cy.url().should("include", "/profile");
    });
});
