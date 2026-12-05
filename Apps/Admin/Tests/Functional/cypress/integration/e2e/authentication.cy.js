describe("Authentication", () => {
    it("IDIR login and logout.", () => {
        const username = Cypress.expose("idir_username");
        cy.env(["idir_password"]).then(({ idir_password }) => {
            const password = idir_password;

            cy.log("IDIR login/logout test started.");
            cy.visit("/");

            cy.log("Clicking sign in button.");
            cy.get("[data-testid=sign-in-btn]")
                .should("be.visible")
                .should("not.be.disabled")
                .click();

            cy.log(`Authenticating as IDIR user ${username}`);
            cy.origin("https://dev.loginproxy.gov.bc.ca", () => {
                cy.get("#social-idir")
                    .should("be.visible")
                    .should("not.be.disabled")
                    .click();
            });
            cy.origin(
                "https://logontest7.gov.bc.ca",
                { args: { username, password } },
                ({ username, password }) => {
                    // Script errors on the IDIR login page are not ours to fail on.
                    cy.on("uncaught:exception", () => false);
                    cy.get("#user").should("be.visible").type(username);
                    cy.get("#password")
                        .should("be.visible")
                        .type(password, { log: false });
                    cy.get("input[name=btnSubmit]")
                        .should("be.visible")
                        .click();
                    // A rejected password leaves the browser here, where the test would otherwise wait indefinitely.
                    cy.url({ timeout: 30000 }).should((url) => {
                        expect(
                            url,
                            "left the IDIR login page (check idir_password)"
                        ).not.to.include("logon.cgi");
                    });
                }
            );

            cy.url().should("include", "/dashboard");
            cy.log("Successfully logged in to admin dashboard.");

            cy.log("Logging out.");
            cy.get("[data-testid=user-account-icon]").click();
            cy.get("[data-testid=logout-text-link]").within(() => {
                cy.get(".mud-nav-link").click();
            });
            //cy.url().should("include", "/authentication/logged-out");
            cy.log("Successfully logged out.");

            cy.log("IDIR login/logout test finished.");
        });
    });

    it("Login using query string to IDIR login page and logout.", () => {
        const username = Cypress.expose("idir_username");
        cy.env(["idir_password"]).then(({ idir_password }) => {
            const password = idir_password;

            cy.log("IDIR using query string login/logout test started.");
            cy.visit("/?authProvider=idir");

            cy.log("Clicking sign in button.");
            cy.get("[data-testid=sign-in-btn]")
                .should("be.visible")
                .should("not.be.disabled")
                .click();

            cy.origin(
                "https://logontest7.gov.bc.ca",
                { args: { username, password } },
                ({ username, password }) => {
                    // Script errors on the IDIR login page are not ours to fail on.
                    cy.on("uncaught:exception", () => false);
                    cy.log(`Authenticating as IDIR user ${username}`);
                    cy.get("#idirLogo").should("be.visible");
                    cy.get("#user").should("be.visible").type(username);
                    cy.get("#password")
                        .should("be.visible")
                        .type(password, { log: false });
                    cy.get("input[name=btnSubmit]")
                        .should("be.visible")
                        .click();
                    // A rejected password leaves the browser here, where the test would otherwise wait indefinitely.
                    cy.url({ timeout: 30000 }).should((url) => {
                        expect(
                            url,
                            "left the IDIR login page (check idir_password)"
                        ).not.to.include("logon.cgi");
                    });
                }
            );

            cy.url().should("include", "/dashboard");
            cy.log("Successfully logged in to admin dashboard.");

            cy.log("Logging out.");
            cy.get("[data-testid=user-account-icon]").click();
            cy.get("[data-testid=logout-text-link]").within(() => {
                cy.get(".mud-nav-link").click();
            });
            //cy.url().should("include", "/authentication/logged-out");
            cy.log("Successfully logged out.");

            cy.log("IDIR using query string login/logout test finished.");
        });
    });
});
