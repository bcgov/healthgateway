import {
    configureFakeSettings,
    fakeLogin,
    useFakeEnvironment,
} from "../../../support/functions/fakeEnvironment";
import { setupStandardFixtures } from "../../../support/functions/intercept";

// Runs against the SPA alone: fixture configuration, fake Keycloak, every API call stubbed.
useFakeEnvironment();

describe("App Tour Authenticated", () => {
    beforeEach(() => {
        configureFakeSettings({});
        setupStandardFixtures();
        fakeLogin("/home");
    });

    // AB#16942 Disable App Tour access
    // Needs the header tour button and its badge (`app-tour-badge`) rebuilt first: the app has neither now
    it.skip("Header tour button should be visible and have badge when tour changes present", () => {
        cy.get("[data-testid=app-tour-button]").should("be.visible");
        cy.get("[data-testid=app-tour-badge]").should("be.visible");

        cy.get("[data-testid=app-tour-button]").click();
        cy.get("[data-testid=app-tour-modal]").should("be.visible");

        // Badge should be removed once tour is opened
        cy.get("[data-testid=app-tour-badge]").should("not.exist");
    });

    function keepClickingNext(resolve) {
        const nextButtonId = "[data-testid=app-tour-next]";

        cy.get("[data-testid=app-tour-modal]")
            .wait(1000) // Ensure all animations are complete
            .then((modal) => {
                if (modal.find(nextButtonId).length) {
                    cy.get(nextButtonId).as("nextBtn").should("be.visible");
                    cy.get("@nextBtn").click();
                    keepClickingNext(resolve);
                } else {
                    resolve();
                }
            });
    }

    // AB#16942 Disable App Tour access
    it.skip("User should be able to move through all slides and use done to close modal", () => {
        cy.get("[data-testid=app-tour-button]").should("be.visible").click();
        cy.get("[data-testid=app-tour-modal]").should("be.visible");

        cy.get("[data-testid=app-tour-skip]").should("be.visible").click();
        cy.get("[data-testid=app-tour-modal]").should("not.exist");

        cy.get("[data-testid=app-tour-button]").click();
        cy.get("[data-testid=app-tour-start]")
            .should("be.visible", "be.enabled")
            .click();

        new Cypress.Promise((resolve) => {
            keepClickingNext(resolve);
        }).then(() => {
            // last slide app-tour-done should be visible
            cy.get("[data-testid=app-tour-done]").should("be.visible").click();

            // modal should be closed
            cy.get("[data-testid=app-tour-modal]").should("not.exist");
        });
    });

    // AB#16942 Disable App Tour access
    // This greatly depends on the tour content, and isn't a great test but will test if the content is there
    it.skip("User should be able to navigate forwards and backwards if greater than 2 slides", () => {
        cy.get("[data-testid=app-tour-button]").should("be.visible").click();
        cy.get("[data-testid=app-tour-modal]").should("be.visible");

        // first slide: back should be disabled
        cy.get("[data-testid=app-tour-back]").should("not.exist");

        cy.get("[data-testid=app-tour-start]")
            .should("be.visible", "be.enabled")
            .click();

        // second slide: either back should be enabled or done should be visible
        cy.get("[data-testid=app-tour-modal]")
            .wait(1000) // Wait for animations to complete
            .then((modal) => {
                if (modal.find("[data-testid=app-tour-back]").length) {
                    cy.get("[data-testid=app-tour-back]")
                        .should("be.visible", "be.enabled")
                        .click()
                        .wait(1000); // Wait for animations to complete
                    cy.get("[data-testid=app-tour-start]").should(
                        "be.visible",
                        "be.enabled"
                    );
                } else {
                    cy.get("[data-testid=app-tour-done]").should("be.visible");
                }
            });
    });
});
