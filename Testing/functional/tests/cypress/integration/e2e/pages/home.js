import { AuthMethod } from "../../../support/constants";
import { immunizationApiVersion } from "../../../support/functions/immunization";
import { prepareImmunizationWait } from "../../../support/functions/timeline";

const homeUrl = "/home";
const reportsUrl = "/reports";
const healthGatewayHdid =
    "P6FFO433A5WPMVTGM7T4ZVWBKCSVNAYGTWTU3J2LWMGUMERKI72A";

// Immunization V1 returns no recommendations for this user (V2 returns 11), so the recommendations
// test runs only against V2. See Testing/functional/tests/disabled.md
const itOnImmunizationV2 = immunizationApiVersion() === 2 ? it : it.skip;

describe("Home Page", () => {
    it("Home - Immunization Card Link to Download Immunization", () => {
        cy.configureSettings({
            homepage: {
                showImmunizationRecordLink: true,
            },
            datasets: [{ name: "immunization", enabled: true }],
        });
        const waitForImmunizations = prepareImmunizationWait(healthGatewayHdid);

        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.username"),
                    password,
                    AuthMethod.KeyCloak,
                    homeUrl,
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );

        cy.get("[data-testid=immunization-record-card-button]")
            .should("be.visible")
            .click();

        cy.location("pathname").should("eq", reportsUrl);
        waitForImmunizations();
        cy.get("[data-testid=immunization-history-report-table]").should(
            "be.visible"
        );
        cy.get("[data-testid=immunizationDateItem]")
            .last()
            .contains(/\d{4}-[A-Z][a-z]{2}-\d{2}/);
    });

    itOnImmunizationV2("Home - Link should open recommendations dialog", () => {
        cy.configureSettings({
            homepage: {
                showRecommendationsLink: true,
            },
            datasets: [{ name: "immunization", enabled: true }],
        });
        const waitForImmunizations = prepareImmunizationWait(healthGatewayHdid);

        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.username"),
                    password,
                    AuthMethod.KeyCloak,
                    homeUrl,
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );

        cy.get("[data-testid=recommendations-card-button]")
            .should("be.visible")
            .click();
        waitForImmunizations();
        cy.get("[data-testid=recommendation-history-report-table]")
            .should("be.visible")
            .find("tbody tr")
            .should("have.length.at.least", 1);
    });
});
