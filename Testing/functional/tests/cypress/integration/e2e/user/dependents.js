import { AuthMethod } from "../../../support/constants";
import {
    getCardSelector,
    getTabButtonSelector,
} from "../../../support/functions/dependent";
import { immunizationUrl } from "../../../support/functions/immunization";

const defaultTimeout = 60000;

function triggerEmptyValidation(selector) {
    cy.get(selector).should("be.enabled").clear().blur();
    cy.get(selector).should("have.attr", "aria-invalid", "true");
}

function deleteDependent(cardSelector, confirmDelete) {
    cy.get(cardSelector).within(() => {
        cy.get("[data-testid=dependentMenuBtn]").click();
    });
    cy.get("[data-testid=deleteDependentMenuBtn]").click();
    cy.get("[data-testid=generic-message-submit-btn]").should("be.visible");
    cy.get("[data-testid=generic-message-ok-btn]").should("be.visible");
    if (confirmDelete) {
        cy.get("[data-testid=generic-message-submit-btn]").click();
    } else {
        cy.get("[data-testid=generic-message-ok-btn]").click();
    }
}

const validDependent = {
    firstName: "Sam ", // Append space to ensure field is trimmed
    lastName: "Testfive ", // Append space to ensure field is trimmed
    wrongLastName: "Testfive2",
    invalidDoB: "2007-Aug-05",
    doB: "2025-Mar-15",
    phn: "9874307168",
    hdid: "645645767756756767",
};

function removeValidDependentIfPresent(username) {
    cy.configureSettings({
        dependents: {
            enabled: true,
        },
        datasets: [
            {
                name: "immunization",
                enabled: true,
            },
        ],
    });
    cy.intercept("GET", "**/UserProfile/*/Dependent*").as(
        "getDependentsForCleanup"
    );
    cy.env(["keycloak.password"]).then(({ "keycloak.password": password }) => {
        cy.login(
            username,
            password,
            AuthMethod.KeyCloak,
            "/dependents",
            "default",
            { cacheAcrossSpecs: true }
        );
    });

    const cardSelector = `[data-testid=dependent-card-${validDependent.phn}]`;
    cy.wait("@getDependentsForCleanup", { timeout: defaultTimeout }).then(
        (interception) => {
            const dependents =
                interception.response?.body?.resourcePayload ?? [];
            const dependentExists = dependents.some(
                (dependent) =>
                    dependent.dependentInformation.PHN === validDependent.phn
            );

            if (!dependentExists) {
                return;
            }

            cy.get(cardSelector, { timeout: defaultTimeout }).should(
                "be.visible"
            );

            cy.intercept("DELETE", "**/UserProfile/*/Dependent/*").as(
                "deleteDependentCleanup"
            );
            deleteDependent(cardSelector, true);
            cy.wait("@deleteDependentCleanup", { timeout: defaultTimeout });
            cy.get(cardSelector).should("not.exist");
        }
    );
}

const protectedDependentWithAllowedDelegation = {
    firstName: "Leroy Desmond",
    lastName: "Tobias",
    doB: "2015-Dec-02",
    phn: "9872868128",
    hdid: "35224807075386200",
};

const protectedDependentWithoutAllowedDelegation = {
    firstName: "Lenny Francesco",
    lastName: "Dansereau",
    doB: "2019-May-14",
    phn: "9872868103",
};

const noHdidDependent = {
    firstName: "Baby Girl",
    lastName: "Reid",
    doB: "2018-Feb-04",
    phn: "9879187222",
};

const validDependentHdid = "162346565465464564565463257";
const agedOutDependentHdid = "232434345442257";
const agedOutDependentDivId = `[data-testid=dependent-is-expired-div-${agedOutDependentHdid}]`;
const agedOutDependentName = "John T";
const agedOutDependentRemoveButtonId = `[data-testid=remove-dependent-btn-${agedOutDependentHdid}]`;

const immunizationReportFormats = ["pdf", "csv", "xlsx"];

function registerValidDependent() {
    cy.get("[data-testid=add-dependent-button]").click();
    cy.get("[data-testid=new-dependent-modal-form]").should(
        "exist",
        "be.visible"
    );

    cy.get("[data-testid=dependent-first-name-input]")
        .clear()
        .type(validDependent.firstName);
    cy.get("[data-testid=dependent-last-name-input]")
        .clear()
        .type(validDependent.lastName);
    cy.get("[data-testid=dependent-date-of-birth-input]")
        .clear()
        .type(validDependent.doB);
    cy.get("[data-testid=dependent-phn-input]")
        .clear()
        .type(validDependent.phn);
    cy.setChecked("[data-testid=dependent-terms-checkbox]");

    cy.intercept("POST", "**/UserProfile/*/Dependent").as("postDependent");
    cy.get("[data-testid=register-dependent-btn]").click();
    cy.wait("@postDependent", { timeout: defaultTimeout });
    cy.get("[data-testid=add-dependent-dialog]").should("not.exist");
}

function assertValidDependentCard() {
    cy.get(`[data-testid=dependent-card-${validDependent.phn}]`)
        .as("newDependentCard")
        .within(() => {
            cy.get("[data-testid=dependentName]")
                .contains(validDependent.firstName.trim())
                .contains(validDependent.lastName.trim());
            cy.get("[data-testid=dependentPHN]").should(
                "have.value",
                validDependent.phn
            );
            cy.get("[data-testid=dependentDOB]").should(
                "have.value",
                validDependent.doB
            );
        });
}

function openImmunizationTab(hdid, cardSelector) {
    const tabSelector = `[data-testid=immunization-tab-title-${hdid}]`;
    if (cardSelector) {
        cy.get(cardSelector).within(() => cy.get(tabSelector).click());
    } else {
        cy.get(tabSelector).click();
    }
}

function verifyImmunizationReportDownloads(hdid, tab, formats) {
    cy.intercept("POST", "**/Report").as("postReport");

    for (const format of formats) {
        cy.get(`[data-testid=download-immunization-${tab}-report-btn-${hdid}]`)
            .should("be.visible", "be.enabled")
            .click();
        cy.get(
            `[data-testid=download-immunization-${tab}-report-${format}-btn-${hdid}]`
        )
            .should("be.visible")
            .click();

        cy.get("[data-testid=generic-message-modal]").should("be.visible");
        cy.get("[data-testid=generic-message-submit-btn]").click();
        cy.wait("@postReport", { timeout: defaultTimeout }).then(
            ({ response }) => {
                expect(response.statusCode).to.eq(200);
                cy.verifyDownload(
                    `HealthGatewayDependentImmunizationReport.${format}`,
                    {
                        timeout: defaultTimeout,
                        interval: 5000,
                    }
                );
            }
        );
    }
}

function verifyImmunizationTab(hdid, tab, formats) {
    cy.get(`[data-testid=immunization-tab-div-${hdid}]`).within(() => {
        cy.contains("[role=tab]", tab).click();
    });
    cy.get(`[data-testid=immunization-${tab.toLowerCase()}-table-${hdid}]`, {
        timeout: defaultTimeout,
    })
        .find("tr")
        .should("have.length.greaterThan", 1);

    verifyImmunizationReportDownloads(hdid, tab.toLowerCase(), formats);
}

describe("dependents", () => {
    beforeEach(function () {
        cy.configureSettings({
            dependents: {
                enabled: true,
                // Apply the test configuration before authenticating once.
                timelineEnabled:
                    this.currentTest.title ===
                    "Validate and remove aged out dependent",
            },
            datasets: [
                {
                    name: "immunization",
                    enabled: true,
                },
                {
                    name: "covid19TestResult",
                    enabled: true,
                },
                {
                    name: "clinicalDocument",
                    enabled: true,
                },
                {
                    name: "labResult",
                    enabled: true,
                },
            ],
        });
        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.username"),
                    password,
                    AuthMethod.KeyCloak,
                    "/dependents",
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );
    });

    // Ensure this test executes before any dependent-adding tests to validate the seeded baseline.
    // John Tester and Tory D'Bill Nicodemus are expired as dependents from seed data.
    // John Tester will be removed when Validate and remove aged out dependent is executed.
    // Tory D'Bill Nicodemus is used by Swagger immunization and laboratory tests so do not use to delete in any dependent tests.
    // ROMIL SWAN, Jeffrey Lawrence Stallings and Jennifer Testfour are non-deceased and non-expired dependents.
    // Leroy Tobias will be added when Validate Add Protected PHN With Allowed Delegation test is executed.
    // Hdid: MPOLGP66AV4PPDB6ZMYEWQ63WKRYPM4EPDW5MSXA2LA65EQOEMCQ is deceased and should not show up.
    // Sam Testfive is used in CRUD Operations test.
    it("Validate only non-deceased dependents (5 of 6) are rendered", () => {
        cy.get("[data-testid^=dependent-card-]").should("have.length", 5);
    });

    it("Validate and remove aged out dependent", () => {
        const hdid = agedOutDependentHdid;

        cy.get(getCardSelector(hdid))
            .scrollIntoView()
            .as("agedOutDependentCard")
            .within(() => {
                cy.get("[data-testid=dependentName]").contains(
                    agedOutDependentName
                );
                cy.get(agedOutDependentDivId).should("be.visible");

                const profileTabButtonSelector = getTabButtonSelector(
                    hdid,
                    "profile"
                );
                cy.get(profileTabButtonSelector)
                    .should("be.visible")
                    .and("be.disabled");
            });

        cy.intercept("DELETE", "**/UserProfile/*/Dependent/*").as(
            "deleteAgedOutDependent"
        );
        cy.get("@agedOutDependentCard").within(() => {
            cy.get(agedOutDependentRemoveButtonId).click();
        });

        cy.wait("@deleteAgedOutDependent", { timeout: defaultTimeout })
            .its("response.statusCode")
            .should("eq", 200);
        cy.get(getCardSelector(hdid)).should("not.exist");
    });

    it("Validate Text Fields on Add Dependent Modal", () => {
        //Validate Main Add Button
        cy.get("[data-testid=add-dependent-button]")
            .should("be.enabled", "be.visible")
            .click();

        cy.get("[data-testid=new-dependent-modal-form]").should(
            "exist",
            "be.visible"
        );
        //Validate First Name
        triggerEmptyValidation("[data-testid=dependent-first-name-input]");
        // Validate Last Name
        triggerEmptyValidation("[data-testid=dependent-last-name-input]");
        //Validate Date of Birth
        cy.get("[data-testid=dependent-date-of-birth-input]").should(
            "be.enabled"
        );
        // Validate PHN input
        triggerEmptyValidation("[data-testid=dependent-phn-input]");
        // Validate Cancel out of the form
        cy.get("[data-testid=cancel-dependent-registration-btn]")
            .should("be.enabled", "be.visible")
            .click();
        // Validate the modal is done
        cy.get("[data-testid=add-dependent-dialog]").should("not.exist");
    });

    it("Validate Maximum Age Check", () => {
        // Validate that adding a dependent fails when they are over the age of 12
        cy.get("[data-testid=add-dependent-button]").click();
        cy.get("[data-testid=new-dependent-modal-form]").should("be.visible");
        cy.get("[data-testid=dependent-first-name-input]").type(
            validDependent.firstName
        );
        cy.get("[data-testid=dependent-last-name-input]").type(
            validDependent.lastName
        );
        cy.get("[data-testid=dependent-date-of-birth-input]")
            .type(validDependent.invalidDoB)
            .blur();
        cy.get("[data-testid=dependent-phn-input]").type(validDependent.phn);
        cy.setChecked("[data-testid=dependent-terms-checkbox]");

        // A user cannot submit an over-age dependent: the age rule is shown
        // and registration stays unavailable while the dialog remains open.
        cy.get("[data-testid=dependent-date-of-birth-input]").should(
            "have.attr",
            "aria-invalid",
            "true"
        );
        cy.get("[data-testid=new-dependent-modal-form]").should(
            "contain.text",
            "Dependent must be under the age of"
        );
        cy.get("[data-testid=register-dependent-btn]").should("be.disabled");
        cy.get("[data-testid=add-dependent-dialog]").should("exist");

        cy.get("[data-testid=cancel-dependent-registration-btn]").click();
        cy.get("[data-testid=add-dependent-dialog]").should("not.exist");
    });

    it("Validate Data Mismatch", () => {
        cy.get("[data-testid=add-dependent-button]").click();

        cy.get("[data-testid=new-dependent-modal-form]").should(
            "exist",
            "be.visible"
        );

        cy.get("[data-testid=dependent-first-name-input]")
            .clear()
            .type(validDependent.firstName);
        cy.get("[data-testid=dependent-last-name-input]")
            .clear()
            .type(validDependent.wrongLastName);
        cy.get("[data-testid=dependent-date-of-birth-input]")
            .clear()
            .type(validDependent.doB);
        cy.get("[data-testid=dependent-phn-input]")
            .clear()
            .type(validDependent.phn);
        cy.setChecked("[data-testid=dependent-terms-checkbox]");

        cy.get("[data-testid=register-dependent-btn]").click();

        // Validate the modal is not done
        cy.get("[data-testid=add-dependent-dialog]").should("exist");
        cy.get("[data-testid=dependent-error-text]").should(
            "exist",
            "be.visible",
            "not.be.empty"
        );
        cy.get("[data-testid=not-condensed-error-contact-message]").should(
            "exist",
            "be.visible",
            "not.be.empty"
        );
        cy.get("[data-testid=cancel-dependent-registration-btn]").click();
    });

    it("Validate Add Protected PHN Without Allowed Delegation", () => {
        cy.get("[data-testid=add-dependent-button]").click();

        cy.get("[data-testid=new-dependent-modal-form]").should(
            "exist",
            "be.visible"
        );

        cy.get("[data-testid=dependent-first-name-input]")
            .clear()
            .type(protectedDependentWithoutAllowedDelegation.firstName);
        cy.get("[data-testid=dependent-last-name-input]")
            .clear()
            .type(protectedDependentWithoutAllowedDelegation.lastName);
        cy.get("[data-testid=dependent-date-of-birth-input]")
            .clear()
            .type(protectedDependentWithoutAllowedDelegation.doB);
        cy.get("[data-testid=dependent-phn-input]")
            .clear()
            .type(protectedDependentWithoutAllowedDelegation.phn);
        cy.setChecked("[data-testid=dependent-terms-checkbox]");

        cy.get("[data-testid=register-dependent-btn]").click();

        // Validate the modal is not done
        cy.get("[data-testid=add-dependent-dialog]").should("exist");
        cy.get("[data-testid=dependent-error-text]").should(
            "exist",
            "be.visible",
            "not.be.empty"
        );
        cy.get("[data-testid=condensed-error-contact-message]").should(
            "exist",
            "be.visible",
            "not.be.empty"
        );
        cy.get("[data-testid=cancel-dependent-registration-btn]").click();
    });

    it("Validate No HDID", () => {
        cy.get("[data-testid=add-dependent-button]").click();

        cy.get("[data-testid=new-dependent-modal-form]").should(
            "exist",
            "be.visible"
        );

        cy.get("[data-testid=dependent-first-name-input]")
            .clear()
            .type(noHdidDependent.firstName);
        cy.get("[data-testid=dependent-last-name-input]")
            .clear()
            .type(noHdidDependent.lastName);
        cy.get("[data-testid=dependent-date-of-birth-input]")
            .clear()
            .type(noHdidDependent.doB);
        cy.get("[data-testid=dependent-phn-input]")
            .clear()
            .type(noHdidDependent.phn);
        cy.setChecked("[data-testid=dependent-terms-checkbox]");

        cy.intercept("POST", "**/UserProfile/*/Dependent").as("postDependent");
        cy.get("[data-testid=register-dependent-btn]").click();
        cy.wait("@postDependent", { timeout: defaultTimeout });

        // Validate the modal is not done
        cy.get("[data-testid=add-dependent-dialog]").should("exist");
        cy.get("[data-testid=dependent-error-text]").should(
            "exist",
            "be.visible",
            "not.be.empty"
        );
        cy.get("[data-testid=cancel-dependent-registration-btn]").click();
    });

    it("Validate Immunization History and Schedule - Verify result and download", () => {
        cy.setupDownloads();
        openImmunizationTab(validDependentHdid);
        verifyImmunizationTab(
            validDependentHdid,
            "History",
            immunizationReportFormats
        );
        verifyImmunizationTab(
            validDependentHdid,
            "Schedule",
            immunizationReportFormats
        );
    });

    // test should be skipped until PHSA fixes test data for this dependent
    it.skip("Validate Lab Results - Verify result and download", () => {
        cy.log("Validating Lab Results Tab - Verify result and download");

        cy.get(
            `[data-testid=lab-results-tab-title-${validDependentHdid}]`
        ).click();

        // Expecting more than 1 row to return because also need to consider the table headers.
        cy.get(`[data-testid=lab-results-table-${validDependentHdid}]`)
            .find("tr")
            .should("have.length.greaterThan", 1);

        cy.get(
            `[data-testid=lab-results-report-download-button-${validDependentHdid}-0]`
        ).click();

        cy.get("[data-testid=generic-message-modal]").should("be.visible");
        cy.get("[data-testid=generic-message-submit-btn]").click();

        cy.verifyDownload("Laboratory_Report_JENNIFER_TESTFOUR", {
            timeout: 60000,
            interval: 5000,
            contains: true,
        });
    });
});

describe("Protected Dependents", () => {
    beforeEach(() => {
        cy.configureSettings({
            dependents: {
                enabled: true,
            },
            datasets: [
                {
                    name: "immunization",
                    enabled: true,
                },
                {
                    name: "covid19TestResult",
                    enabled: true,
                },
                {
                    name: "clinicalDocument",
                    enabled: true,
                },
                {
                    name: "labResult",
                    enabled: true,
                },
            ],
        });
        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.username"),
                    password,
                    AuthMethod.KeyCloak,
                    "/dependents",
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );
    });

    it("Validate Add Protected PHN With Allowed Delegation", () => {
        cy.get("[data-testid=add-dependent-button]").click();

        cy.get("[data-testid=new-dependent-modal-form]").should(
            "exist",
            "be.visible"
        );

        cy.get("[data-testid=dependent-first-name-input]")
            .clear()
            .type(protectedDependentWithAllowedDelegation.firstName);
        cy.get("[data-testid=dependent-last-name-input]")
            .clear()
            .type(protectedDependentWithAllowedDelegation.lastName);
        cy.get("[data-testid=dependent-date-of-birth-input]")
            .clear()
            .type(protectedDependentWithAllowedDelegation.doB);
        cy.get("[data-testid=dependent-phn-input]")
            .clear()
            .type(protectedDependentWithAllowedDelegation.phn);
        cy.setChecked("[data-testid=dependent-terms-checkbox]");

        cy.intercept("POST", "**/UserProfile/*/Dependent").as("postDependent");
        cy.get("[data-testid=register-dependent-btn]").click();
        cy.wait("@postDependent", { timeout: defaultTimeout });

        // Validate the modal is done
        cy.get("[data-testid=add-dependent-dialog]").should("not.exist");

        cy.get(
            `[data-testid=dependent-card-${protectedDependentWithAllowedDelegation.phn}]`
        )
            .as("newDependentCard")
            .within(() => {
                // Validate the newly added dependent tab and elements are present
                cy.get("[data-testid=dependentName]")
                    .contains(protectedDependentWithAllowedDelegation.firstName)
                    .contains(protectedDependentWithAllowedDelegation.lastName);
                cy.get("[data-testid=dependentPHN]").should(
                    "have.value",
                    protectedDependentWithAllowedDelegation.phn
                );
                cy.get("[data-testid=dependentDOB]").should(
                    "have.value",
                    protectedDependentWithAllowedDelegation.doB
                );
            });
    });
});

describe("CRUD Operations", () => {
    beforeEach(() => {
        cy.configureSettings({
            dependents: {
                enabled: true,
            },
            datasets: [
                {
                    name: "immunization",
                    enabled: true,
                },
                {
                    name: "clinicalDocument",
                    enabled: true,
                },
                {
                    name: "labResult",
                    enabled: true,
                },
            ],
        });
        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.username"),
                    password,
                    AuthMethod.KeyCloak,
                    "/dependents",
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );
    });

    afterEach(function cleanupFailedDependentTest() {
        if (this.currentTest.state !== "failed") {
            return;
        }

        // A failed attempt can leave the dependent registered for either user,
        // causing Cypress retries to fail validation before cleanup is reached.
        removeValidDependentIfPresent(
            Cypress.expose("keycloak.protected.username")
        );
        removeValidDependentIfPresent(Cypress.expose("keycloak.username"));
    });

    it("Validate Adding, Viewing, and Removing Dependents", () => {
        cy.intercept({
            method: "GET",
            url: immunizationUrl(validDependent.hdid, { version: 2 }),
        }).as("getNewDependentImmunizations");

        cy.log("Adding dependent");
        registerValidDependent();
        assertValidDependentCard();

        // A newly registered dependent is pending for the configured hours: the
        // app shows that their records aren't available yet and doesn't ask for
        // them. Real immunization data is checked for a seeded dependent in
        // "Validate Immunization History and Schedule".
        openImmunizationTab(validDependent.hdid, "@newDependentCard");
        cy.get(
            `[data-testid=immunization-records-pending-${validDependent.hdid}]`
        )
            .should("be.visible")
            .within(() => {
                cy.contains("Records aren't available yet").should(
                    "be.visible"
                );
                cy.contains(
                    /Records for this dependent should be available \d+ hours after you added them\./
                ).should("be.visible");
            });
        cy.get(
            `[data-testid=immunization-tab-div-${validDependent.hdid}]`
        ).should("not.exist");
        cy.get("@getNewDependentImmunizations.all").should("have.length", 0);

        cy.log("Adding same dependent as another user");

        cy.configureSettings({
            dependents: {
                enabled: true,
            },
            datasets: [
                {
                    name: "immunization",
                    enabled: true,
                },
            ],
        });
        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.protected.username"),
                    password,
                    AuthMethod.KeyCloak,
                    "/dependents",
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );
        registerValidDependent();
        assertValidDependentCard();
        cy.log("Removing dependent from other user");

        deleteDependent("@newDependentCard", true);

        cy.log("Removing dependent from original user");

        cy.configureSettings({
            dependents: {
                enabled: true,
            },
            datasets: [
                {
                    name: "immunization",
                    enabled: true,
                },
            ],
        });
        cy.env(["keycloak.password"]).then(
            ({ "keycloak.password": password }) => {
                cy.login(
                    Cypress.expose("keycloak.username"),
                    password,
                    AuthMethod.KeyCloak,
                    "/dependents",
                    "default",
                    { cacheAcrossSpecs: true }
                );
            }
        );

        assertValidDependentCard();
        deleteDependent("@newDependentCard", false);
        deleteDependent("@newDependentCard", true);

        cy.log("Validating Immunization tab - dataset disabled");
        cy.get(`[data-testid=immunization-tab-${validDependent.hdid}]`).should(
            "not.exist"
        );
    });
});
