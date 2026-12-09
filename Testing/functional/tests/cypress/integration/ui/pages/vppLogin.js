import {
    configureFakeSettings,
    useFakeEnvironment,
} from "../../../support/functions/fakeEnvironment";

// Runs against the SPA alone: fixture configuration, fake Keycloak, every API call stubbed.
useFakeEnvironment();
const path = "/vppLogin";
const accessMyHealthUrl =
    "https://dev.vpp.patientportal.ca-1.healtheintent.com/";
const accessMyHealthWebsiteUrl = "https://www.accessmyhealth.ca";
const healthGatewayUrl = "https://www.healthgateway.gov.bc.ca";

describe("VPP Login View", () => {
    beforeEach(() => {
        configureFakeSettings({});
        cy.visit(path);
    });

    it("Navigates to login", () => {
        cy.get("[data-testid=continue-to-hgw-button]")
            .should("be.visible")
            .click();
        cy.location("pathname").should("eq", "/login");
    });

    it("Displays the configured external links", () => {
        cy.get("[data-testid=click-hgw-link]")
            .should("be.visible")
            .should("have.attr", "href", healthGatewayUrl);

        cy.get("@config").should(
            "have.nested.property",
            "webClient.accessMyHealthUrl",
            accessMyHealthUrl
        );
        cy.get("[data-testid=cancel-button]").should("be.visible");
    });

    it("Cancel returns to AccessMyHealth", () => {
        cy.intercept(
            { hostname: new URL(accessMyHealthWebsiteUrl).hostname },
            {
                statusCode: 200,
                headers: { "content-type": "text/html" },
                body: "<html><body>AccessMyHealth</body></html>",
            }
        ).as("accessMyHealth");

        cy.get("[data-testid=cancel-button]").click();
        cy.wait("@accessMyHealth")
            .its("request.url")
            .should("eq", `${accessMyHealthWebsiteUrl}/`);
    });
});
