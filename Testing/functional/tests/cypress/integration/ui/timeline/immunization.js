import {
    configureFakeSettings,
    fakeLogin,
    useFakeEnvironment,
} from "../../../support/functions/fakeEnvironment";
import { stubImmunizations } from "../../../support/functions/immunization";
import { setupStandardFixtures } from "../../../support/functions/intercept";

// Runs against the SPA alone: fixture configuration, fake Keycloak, every API call stubbed.
useFakeEnvironment();

describe("Immunization presentation", () => {
    it("Displays an empty title, valid and invalid doses, and forecast details", () => {
        const emptyTitleDate = "1988-Aug-08";
        const validDoseDate1 = "2021-Jul-14";
        const invalidDoseDate1 = "2021-Mar-30";
        const forecastImmunization = "COVID-19 Non-replicating Viral Vector";
        const forecastDueDate = "2021-08-11";

        cy.fixture("ImmunizationService/immunizationInvalidDoses.json").then(
            (fixture) => {
                // Reuse one response to cover both presentation cases so the
                // application and fixture-backed dataset only load once.
                const response = Cypress._.cloneDeep(fixture);
                response.immunizations[0].immunization.name = "";
                stubImmunizations(response, { alias: "getImmunizations" });
            }
        );
        configureFakeSettings({
            datasets: [
                {
                    name: "immunization",
                    enabled: true,
                },
            ],
        });

        setupStandardFixtures();

        fakeLogin("/timeline");
        cy.wait("@getImmunizations");

        cy.contains("[data-testid=immunizationTitle]", emptyTitleDate)
            .should("be.visible")
            .should("include.text", "Immunizations");
        cy.get("[data-testid=entryCardDate]")
            .contains(validDoseDate1)
            .should("be.visible");
        cy.get("[data-testid=entryCardDate]")
            .contains(invalidDoseDate1)
            .should("be.visible");

        cy.contains("[data-testid=timelineCard]", validDoseDate1)
            .click()
            .within(() => {
                cy.get("[data-testid=immunizationProductTitle]").should(
                    "be.visible"
                );
                cy.get("[data-testid=immunizationAgentNameTitle]").should(
                    "be.visible"
                );
                cy.get("[data-testid=immunizationProviderTitle]").should(
                    "be.visible"
                );
                cy.get("[data-testid=immunizationLotTitle]").should(
                    "be.visible"
                );

                cy.contains("h3", "Forecast").should("be.visible");
                cy.get("[data-testid=forecastDisplayName]").should(
                    "contain.text",
                    forecastImmunization
                );
                cy.get("[data-testid=forecastDueDate]").should(
                    "contain.text",
                    forecastDueDate
                );
            });

        cy.contains("[data-testid=timelineCard]", invalidDoseDate1)
            .click()
            .within(() => {
                cy.get("[data-testid=immunizationProductTitle]").should(
                    "not.exist"
                );
                cy.get("[data-testid=immunizationAgentNameTitle]").should(
                    "be.visible"
                );
                cy.get("[data-testid=immunizationProviderTitle]").should(
                    "not.exist"
                );
                cy.get("[data-testid=immunizationLotTitle]").should(
                    "not.exist"
                );

                cy.contains("h3", "Forecast").should("not.exist");
                cy.get("[data-testid=forecastDisplayName]").should("not.exist");
                cy.get("[data-testid=forecastDueDate]").should("not.exist");
            });
    });
});
