import { getTableRows, selectTab } from "../../utilities/sharedUtilities";
import { performSearch } from "../../utilities/supportUtilities";

const hdid = "P6FFO433A5WPMVTGM7T4ZVWBKCSVNAYGTWTU3J2LWMGUMERKI72A";
const hdidPatientDeceased =
    "MPOLGP66AV4PPDB6ZMYEWQ63WKRYPM4EPDW5MSXA2LA65EQOEMCQ";
const hdidPatientNotUser =
    "C54JQKXANHJK7TIYBRCHJBOKXOIXASNQE76WSRCTOPKOXRMI5OAA";
const phn = "9735353315";
const phnPatientDeceased = "9873224879";
const phnPatientNotUser = "9872868128";
const datasetName = "Immunization";
const badRequest = 400;
const auditReasonInput = "Test block reason";
const auditReasonFeedback =
    "Response status code does not indicate success: 400 (Bad Request).";
const bcCancerLetterLookupRoute =
    "**/Support/Patient/BcCancerScreeningLetter/Lookup*";
const bcCancerLetterRemoveRoute =
    "**/Support/Patient/BcCancerScreeningLetter/Remove*";
const noticeId = "F103D650-5B69-3D0F-15F7-9DCD110A3456";
const noticeIdLowercaseNoHyphens = "f103d6505b693d0f15f79dcd110a3456";
const noticeIdFormatError =
    "Notice ID should look like F103D650-5B69-3D0F-15F7-9DCD110A3456.";
const bcCancerLetterProblemDetails = {
    type: "Health Gateway Exception",
    title: "Error during processing",
    status: 502,
    detail: "Communication error",
};

function selectPatientTab(tabText) {
    selectTab("[data-testid=patient-details-tabs]", tabText);
}

function stubBcCancerLetterLookup(found) {
    cy.intercept("POST", bcCancerLetterLookupRoute, {
        statusCode: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(found),
    }).as("lookupBcCancerLetter");
}

function useRefreshDatesFixture() {
    cy.intercept(
        {
            method: "GET",
            pathname: "**/PatientSupportDetails",
            query: { queryType: "Phn", queryString: phn },
        },
        {
            fixture: "SupportService/patient-details-refresh-dates.json",
        }
    ).as("getPatientSupportDetails");
}

function getRect(selector) {
    return cy
        .get(selector)
        .then(($element) => $element[0].getBoundingClientRect());
}

function openAccountTab() {
    performSearch("PHN", phn);
    selectPatientTab("Account");
}

function findBcCancerLetter(value) {
    cy.get("[data-testid=bc-cancer-letter-notice-id]").clear().type(value);
    cy.get("[data-testid=bc-cancer-letter-find-button]").click();
}

describe("Patient details as admin", () => {
    beforeEach(() => {
        // PHN with results
        cy.intercept(
            "GET",
            `**/Support/Users?queryType=Phn&queryString=${phn}`,
            {
                fixture: "SupportService/users.json",
            }
        ).as("getUsers");

        // PHN deceased
        cy.intercept(
            "GET",
            `**/Support/Users?queryType=Phn&queryString=${phnPatientDeceased}`,
            {
                fixture: "SupportService/users-patient-deceased.json",
            }
        ).as("getUsers");

        // PHN not a user
        cy.intercept(
            "GET",
            `**/Support/Users?queryType=Phn&queryString=${phnPatientNotUser}`,
            {
                fixture: "SupportService/users-patient-not-user.json",
            }
        ).as("getUsers");

        // Patient Details
        cy.intercept(
            {
                method: "GET",
                pathname: "**/PatientSupportDetails",
                query: { queryType: "Phn", queryString: phn },
            },
            {
                fixture: "SupportService/patient-details.json",
            }
        ).as("getPatientSupportDetails");

        // Patient Details with deceased PHN
        cy.intercept(
            {
                method: "GET",
                pathname: "**/PatientSupportDetails",
                query: { queryType: "Phn", queryString: phnPatientDeceased },
            },
            {
                fixture: "SupportService/patient-details.json",
            }
        ).as("getPatientSupportDetails");

        // Patient Details with not a user PHN
        cy.intercept(
            {
                method: "GET",
                pathname: "**/PatientSupportDetails",
                query: { queryType: "Phn", queryString: phnPatientNotUser },
            },
            {
                fixture: "SupportService/patient-details.json",
            }
        ).as("getPatientSupportDetails");

        // Block Access
        cy.intercept(
            "PUT",
            `**/Support/P6FFO433A5WPMVTGM7T4ZVWBKCSVNAYGTWTU3J2LWMGUMERKI72A/BlockAccess`,
            {
                statusCode: badRequest,
            }
        );

        cy.env(["keycloak_password"]).then(({ keycloak_password }) => {
            cy.login(
                Cypress.expose("keycloak_username"),
                keycloak_password,
                "/support"
            );
        });
    });

    it("Verify patient details", () => {
        performSearch("PHN", phn);

        selectPatientTab("Profile");

        cy.get("[data-testid=patient-name]").should("be.visible");
        cy.get("[data-testid=patient-dob]").should("be.visible");
        cy.get("[data-testid=patient-phn]").should("be.visible");
        cy.get("[data-testid=patient-physical-address]").should("be.visible");
        cy.get("[data-testid=patient-mailing-address]").should("be.visible");

        selectPatientTab("Account");

        cy.get("[data-testid=patient-hdid]")
            .should("be.visible")
            .contains(hdid);

        cy.get("[data-testid=api-registration]")
            .should("be.visible")
            .contains("True");

        cy.get("[data-testid=profile-created-datetime]").should("be.visible");
        cy.get("[data-testid=profile-last-login-datetime]").should(
            "be.visible"
        );
        getTableRows("[data-testid=messaging-verification-table]").should(
            "have.length",
            2
        );
    });

    it("Verify labs overnight check and repair", () => {
        cy.intercept("POST", "**/Support/Patient/ScheduleHealthDataRefresh*", {
            statusCode: 200,
        }).as("scheduleHealthDataRefresh");

        performSearch("PHN", phn);

        selectPatientTab("Account");

        cy.get("[data-testid=labs-cache-refresh-button]")
            .should("contain.text", "Schedule overnight check and repair")
            .click();

        cy.wait("@scheduleHealthDataRefresh");
        cy.contains(
            ".mud-snackbar",
            "Overnight check and repair scheduled successfully."
        ).should("be.visible");
    });

    it("Verify labs overnight check and repair error", () => {
        cy.intercept("POST", "**/Support/Patient/ScheduleHealthDataRefresh*", {
            statusCode: 502,
            body: {
                type: "Health Gateway Exception",
                title: "Error during processing",
                status: 502,
                detail: "Communication error",
            },
        }).as("scheduleHealthDataRefresh");

        performSearch("PHN", phn);

        selectPatientTab("Account");

        cy.get("[data-testid=labs-cache-refresh-button]").click();

        cy.wait("@scheduleHealthDataRefresh");
        cy.contains(
            ".mud-snackbar",
            "Unable to schedule overnight check and repair. Please try again later."
        ).should("be.visible");
        cy.get("[data-testid=labs-cache-refresh-button]").should(
            "not.be.disabled"
        );
    });

    it("Verify imaging overnight check and repair", () => {
        cy.intercept("POST", "**/Support/Patient/ScheduleHealthDataRefresh*", {
            statusCode: 200,
        }).as("scheduleHealthDataRefresh");

        performSearch("PHN", phn);

        selectPatientTab("Account");

        cy.get("[data-testid=imaging-cache-refresh-button]")
            .should("contain.text", "Schedule overnight check and repair")
            .click();

        cy.wait("@scheduleHealthDataRefresh");
        cy.contains(
            ".mud-snackbar",
            "Overnight check and repair scheduled successfully."
        ).should("be.visible");
    });

    it("Verify imaging overnight check and repair error", () => {
        cy.intercept("POST", "**/Support/Patient/ScheduleHealthDataRefresh*", {
            statusCode: 502,
            body: {
                type: "Health Gateway Exception",
                title: "Error during processing",
                status: 502,
                detail: "Communication error",
            },
        }).as("scheduleHealthDataRefresh");

        performSearch("PHN", phn);

        selectPatientTab("Account");

        cy.get("[data-testid=imaging-cache-refresh-button]").click();

        cy.wait("@scheduleHealthDataRefresh");
        cy.contains(
            ".mud-snackbar",
            "Unable to schedule overnight check and repair. Please try again later."
        ).should("be.visible");
        cy.get("[data-testid=imaging-cache-refresh-button]").should(
            "not.be.disabled"
        );
    });

    it("Verify patient deceased", () => {
        performSearch("PHN", phnPatientDeceased);

        selectPatientTab("Profile");

        cy.get("[data-testid=patient-name]").should("be.visible");
        cy.get("[data-testid=patient-dob]").should("be.visible");
        cy.get("[data-testid=patient-phn]").should("be.visible");
        cy.get("[data-testid=patient-physical-address]").should("be.visible");
        cy.get("[data-testid=patient-mailing-address]").should("be.visible");

        selectPatientTab("Account");

        cy.get("[data-testid=patient-hdid]")
            .should("be.visible")
            .contains(hdidPatientDeceased);
        cy.get("[data-testid=profile-created-datetime]").should("not.exist");
        cy.get("[data-testid=profile-last-login-datetime]").should("not.exist");
        cy.get("[data-testid=messaging-verification-table]").should(
            "not.exist"
        );
        cy.get("[data-testid=no-hg-profile]").should("be.visible");

        cy.get("[data-testid=user-banner-feedback-status-warning-message]")
            .should("be.visible")
            .contains("Patient is deceased");
    });

    it("Verify patient not a user", () => {
        performSearch("PHN", phnPatientNotUser);

        selectPatientTab("Profile");

        cy.get("[data-testid=patient-name]").should("be.visible");
        cy.get("[data-testid=patient-dob]").should("be.visible");
        cy.get("[data-testid=patient-phn]").should("be.visible");
        cy.get("[data-testid=patient-physical-address]").should("be.visible");
        cy.get("[data-testid=patient-mailing-address]").should("be.visible");

        selectPatientTab("Account");

        cy.get("[data-testid=patient-hdid]")
            .should("be.visible")
            .contains(hdidPatientNotUser);

        cy.get("[data-testid=profile-created-datetime]").should("not.exist");
        cy.get("[data-testid=profile-last-login-datetime]").should("not.exist");
        cy.get("[data-testid=messaging-verification-table]").should(
            "not.exist"
        );
        cy.get("[data-testid=no-hg-profile]").should("be.visible");

        cy.get("[data-testid=user-banner-feedback-status-warning-message]")
            .should("be.visible")
            .contains("Patient is not a user");
    });

    it("Verify block access modal handles 400 error", () => {
        performSearch("PHN", phn);

        selectPatientTab("Account");

        cy.get("[data-testid=patient-hdid]")
            .should("be.visible")
            .contains(hdid);

        selectPatientTab("Manage");

        cy.get("[data-testid=block-access-loader]").should("not.be.visible");

        cy.get(`[data-testid=block-access-switch-${datasetName}]`)
            .should("exist")
            .click();

        cy.get(`[data-testid=block-access-switch-${datasetName}]`).should(
            "be.checked"
        );

        cy.get("[data-testid=block-access-save]")
            .should("exist", "be.visible")
            .click();

        cy.get("[data-testid=audit-reason-input]")
            .should("be.visible")
            .type(auditReasonInput);

        cy.get("body").click(0, 0);
        cy.get("[data-testid=audit-confirm-button]")
            .should("be.visible")
            .click();

        cy.get("[data-testid=audit-reason-feedback]")
            .should("be.visible")
            .contains(auditReasonFeedback);

        cy.get("[data-testid=audit-cancel-button]")
            .should("be.visible")
            .click();
    });

    it("Verify account tab text and date format", () => {
        openAccountTab();

        cy.contains("h6", "Account details").should("be.visible");
        cy.contains("Account created").should("be.visible");
        cy.contains("Last login").should("be.visible");
        cy.contains("API registration").should("be.visible");
        cy.get("[data-testid=profile-created-datetime]")
            .invoke("text")
            .should("match", /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} (AM|PM)$/);
        cy.get("[data-testid=profile-last-login-datetime]")
            .invoke("text")
            .should("match", /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} (AM|PM)$/);
        cy.get("[data-testid=messaging-verification-table]")
            .should("contain.text", "Verification date")
            .and("contain.text", "Verification code");
    });

    it("Verify lab results and diagnostic imaging reports sections", () => {
        useRefreshDatesFixture();
        openAccountTab();

        cy.contains("h6", "Lab results").should("be.visible");
        cy.contains(
            "Source: Provincial Laboratory Information Solution (PLIS)"
        ).should("be.visible");
        cy.get("[data-testid=last-labs-refresh-date]").should(
            "contain.text",
            "Last new data from PLIS: 2026-02-23"
        );
        cy.contains("h6", "Diagnostic imaging reports").should("be.visible");
        cy.contains("Source: Provincial Digital Imaging Vault (PDIV)").should(
            "be.visible"
        );
        cy.get("[data-testid=last-imaging-refresh-date]").should(
            "contain.text",
            "Last new data from PDIV: 2025-12-27"
        );
    });

    it("Verify lab results and diagnostic imaging reports show not available without dates", () => {
        openAccountTab();

        cy.get("[data-testid=last-labs-refresh-date]").should(
            "contain.text",
            "Last new data from PLIS: Not available"
        );
        cy.get("[data-testid=last-imaging-refresh-date]").should(
            "contain.text",
            "Last new data from PDIV: Not available"
        );
    });

    it("Verify sections sit side by side on a wide screen", () => {
        cy.viewport(1920, 1080);
        openAccountTab();

        getRect("[data-testid=last-labs-refresh-date]").then((labs) => {
            getRect("[data-testid=last-imaging-refresh-date]").then(
                (imaging) => {
                    expect(labs.left).to.be.lessThan(imaging.left);
                    expect(Math.round(labs.top)).to.equal(
                        Math.round(imaging.top)
                    );
                }
            );
            getRect("[data-testid=profile-created-datetime]").then(
                (created) => {
                    expect(Math.round(labs.left)).to.equal(
                        Math.round(created.left)
                    );
                }
            );
        });
        getRect("[data-testid=last-imaging-refresh-date]").then((imaging) => {
            getRect("[data-testid=profile-last-login-datetime]").then(
                (lastLogin) => {
                    expect(Math.round(imaging.left)).to.equal(
                        Math.round(lastLogin.left)
                    );
                }
            );
        });
    });

    it("Verify sections stack on a narrow screen", () => {
        cy.viewport(600, 900);
        openAccountTab();

        getRect("[data-testid=last-labs-refresh-date]").then((labs) => {
            getRect("[data-testid=last-imaging-refresh-date]").then(
                (imaging) => {
                    expect(imaging.top).to.be.greaterThan(labs.bottom);
                }
            );
        });
    });

    it("Verify schedule buttons", () => {
        openAccountTab();

        ["labs", "imaging"].forEach((prefix) => {
            cy.get(`[data-testid=${prefix}-cache-refresh-button]`)
                .should("contain.text", "Schedule overnight check and repair")
                .and("have.css", "text-transform", "none")
                .find(".mud-button-icon-end .fa-clock")
                .should("exist");
            getRect(`[data-testid=last-${prefix}-refresh-date]`).then(
                (card) => {
                    getRect(
                        `[data-testid=${prefix}-cache-refresh-button]`
                    ).then((button) => {
                        expect(button.top).to.be.greaterThan(card.top + 40);
                        expect(button.left - card.left).to.be.lessThan(40);
                    });
                }
            );
        });
    });

    it("Verify BC Cancer screening letters section", () => {
        openAccountTab();

        cy.contains("h6", "BC Cancer screening letters").should("be.visible");
        cy.contains("Find a BC Cancer screening letter").should("be.visible");
        cy.get("[data-testid=bc-cancer-letter-notice-id]")
            .should("be.visible")
            .and("have.attr", "placeholder", "36-character ID");
        cy.get("[data-testid=bc-cancer-letter-result]")
            .should("contain.text", "Result will appear here")
            .and("have.attr", "role", "status")
            .and("have.attr", "aria-live", "polite");
        cy.get("[data-testid=bc-cancer-letter-remove-button]").should(
            "not.exist"
        );
        cy.get("[data-testid=bc-cancer-letter-find-button]").should(
            "have.css",
            "text-transform",
            "none"
        );
    });

    it("Verify BC Cancer screening letter found", () => {
        stubBcCancerLetterLookup(true);
        openAccountTab();

        findBcCancerLetter(noticeId);

        cy.wait("@lookupBcCancerLetter");
        cy.get("[data-testid=bc-cancer-letter-result]").should(
            "contain.text",
            "Letter found"
        );
        cy.contains("Does this letter require removal?").should("be.visible");
        cy.get("[data-testid=bc-cancer-letter-remove-button]")
            .should("be.visible")
            .and("have.css", "text-transform", "none");
    });

    it("Verify BC Cancer screening letter not found", () => {
        stubBcCancerLetterLookup(false);
        openAccountTab();

        cy.get("[data-testid=bc-cancer-letter-notice-id]")
            .clear()
            .type(`${noticeId}{enter}`);

        cy.wait("@lookupBcCancerLetter");
        cy.get("[data-testid=bc-cancer-letter-result]").should(
            "contain.text",
            "No letter found"
        );
        cy.get("[data-testid=bc-cancer-letter-remove-button]").should(
            "not.exist"
        );
    });

    it("Verify BC Cancer screening letter request format", () => {
        stubBcCancerLetterLookup(false);
        openAccountTab();

        cy.get("[data-testid=bc-cancer-letter-notice-id]")
            .clear()
            .type(noticeIdLowercaseNoHyphens)
            .should("have.value", noticeIdLowercaseNoHyphens.toUpperCase());
        cy.get("[data-testid=bc-cancer-letter-find-button]").click();

        cy.wait("@lookupBcCancerLetter")
            .its("request.body")
            .should("deep.equal", { phn, noticeId });
    });

    it("Verify BC Cancer screening letter ignores Enter while lookup runs", () => {
        cy.intercept("POST", bcCancerLetterLookupRoute, {
            delay: 2000,
            statusCode: 200,
            headers: { "content-type": "application/json" },
            body: "false",
        }).as("lookupBcCancerLetter");
        openAccountTab();

        cy.get("[data-testid=bc-cancer-letter-notice-id]")
            .clear()
            .type(`${noticeId}{enter}`)
            .type("{enter}");

        cy.wait("@lookupBcCancerLetter");
        cy.get("[data-testid=bc-cancer-letter-result]").should(
            "contain.text",
            "No letter found"
        );
        cy.get("@lookupBcCancerLetter.all").should("have.length", 1);
    });

    it("Verify BC Cancer screening letter validation", () => {
        stubBcCancerLetterLookup(false);
        openAccountTab();

        cy.get("[data-testid=bc-cancer-letter-find-button]").click();
        cy.contains("Enter a Notice ID.").should("be.visible");

        findBcCancerLetter("not-a-notice-id");
        cy.contains(noticeIdFormatError).should("be.visible");

        cy.get("@lookupBcCancerLetter.all").should("have.length", 0);
    });

    it("Verify BC Cancer screening letter lookup error", () => {
        cy.intercept("POST", bcCancerLetterLookupRoute, {
            statusCode: 502,
            body: bcCancerLetterProblemDetails,
        }).as("lookupBcCancerLetter");
        openAccountTab();

        findBcCancerLetter(noticeId);

        cy.wait("@lookupBcCancerLetter");
        cy.contains(
            ".mud-snackbar",
            "Unable to find the BC Cancer screening letter. Please try again later."
        ).should("be.visible");
        cy.get("[data-testid=bc-cancer-letter-result]")
            .invoke("text")
            .should("match", /^\s*$/);
    });

    it("Verify BC Cancer screening letter remove cancelled", () => {
        stubBcCancerLetterLookup(true);
        cy.intercept("POST", bcCancerLetterRemoveRoute, {
            statusCode: 200,
        }).as("removeBcCancerLetter");
        openAccountTab();
        findBcCancerLetter(noticeId);
        cy.wait("@lookupBcCancerLetter");

        cy.get("[data-testid=bc-cancer-letter-remove-button]").click();
        cy.get("[data-testid=confirm-remove-message]").should(
            "contain.text",
            noticeId
        );
        cy.get("[data-testid=confirm-cancel-btn]").click();

        cy.get("@removeBcCancerLetter.all").should("have.length", 0);
        cy.get("[data-testid=bc-cancer-letter-remove-button]").should(
            "be.visible"
        );
    });

    it("Verify BC Cancer screening letter remove confirmed", () => {
        let found = true;
        cy.intercept("POST", bcCancerLetterLookupRoute, (req) => {
            req.reply({
                statusCode: 200,
                headers: { "content-type": "application/json" },
                body: JSON.stringify(found),
            });
        }).as("lookupBcCancerLetter");
        cy.intercept("POST", bcCancerLetterRemoveRoute, (req) => {
            found = false;
            req.reply({ statusCode: 200 });
        }).as("removeBcCancerLetter");
        openAccountTab();
        findBcCancerLetter(noticeId);
        cy.wait("@lookupBcCancerLetter");

        cy.get("[data-testid=bc-cancer-letter-remove-button]").click();
        cy.get("[data-testid=confirm-remove-btn]").click();

        cy.wait("@removeBcCancerLetter")
            .its("request.body")
            .should("deep.equal", { phn, noticeId });
        cy.contains(
            ".mud-snackbar",
            "BC Cancer screening letter removed."
        ).should("be.visible");
        cy.wait("@lookupBcCancerLetter");
        cy.get("[data-testid=bc-cancer-letter-result]").should(
            "contain.text",
            "No letter found"
        );
        cy.get("[data-testid=bc-cancer-letter-remove-button]").should(
            "not.exist"
        );
    });

    it("Verify BC Cancer screening letter remove error", () => {
        stubBcCancerLetterLookup(true);
        cy.intercept("POST", bcCancerLetterRemoveRoute, {
            statusCode: 502,
            body: bcCancerLetterProblemDetails,
        }).as("removeBcCancerLetter");
        openAccountTab();
        findBcCancerLetter(noticeId);
        cy.wait("@lookupBcCancerLetter");

        cy.get("[data-testid=bc-cancer-letter-remove-button]").click();
        cy.get("[data-testid=confirm-remove-btn]").click();

        cy.wait("@removeBcCancerLetter");
        cy.contains(
            ".mud-snackbar",
            "Unable to remove the BC Cancer screening letter. Please try again later."
        ).should("be.visible");
        cy.get("[data-testid=bc-cancer-letter-remove-button]").should(
            "be.visible"
        );
    });
});

describe("Patient details as reviewer", () => {
    beforeEach(() => {
        cy.intercept(
            "GET",
            `**/Support/Users?queryType=Phn&queryString=${phn}`,
            {
                fixture: "SupportService/users.json",
            }
        ).as("getUsers");

        cy.intercept(
            {
                method: "GET",
                pathname: "**/PatientSupportDetails",
                query: { queryType: "Phn", queryString: phn },
            },
            {
                fixture: "SupportService/patient-details.json",
            }
        ).as("getPatientSupportDetails");

        cy.env(["keycloak_password"]).then(({ keycloak_password }) => {
            cy.login(
                Cypress.expose("keycloak_reviewer_username"),
                keycloak_password,
                "/support"
            );
        });
    });

    it("Verify BC Cancer screening letters section is not shown", () => {
        openAccountTab();

        cy.get("[data-testid=patient-hdid]").should("be.visible");
        cy.contains("BC Cancer screening letters").should("not.exist");
        cy.get("[data-testid=bc-cancer-letter-notice-id]").should("not.exist");
    });
});

describe("Patient details as support", () => {
    beforeEach(() => {
        // PHN deceased
        cy.intercept(
            "GET",
            `**/Support/Users?queryType=Phn&queryString=${phnPatientDeceased}`,
            {
                fixture: "SupportService/users-patient-deceased.json",
            }
        ).as("getUsers");

        // PHN not a user
        cy.intercept(
            "GET",
            `**/Support/Users?queryType=Phn&queryString=${phnPatientNotUser}`,
            {
                fixture: "SupportService/users-patient-not-user.json",
            }
        ).as("getUsers");

        // Patient Details with deceased PHN
        cy.intercept(
            {
                method: "GET",
                pathname: "**/PatientSupportDetails",
                query: { queryType: "Phn", queryString: phnPatientDeceased },
            },
            {
                fixture: "SupportService/patient-details.json",
            }
        ).as("getPatientSupportDetails");

        // Patient Details with not a user PHN
        cy.intercept(
            {
                method: "GET",
                pathname: "**/PatientSupportDetails",
                query: { queryType: "Phn", queryString: phnPatientNotUser },
            },
            {
                fixture: "SupportService/patient-details.json",
            }
        ).as("getPatientSupportDetails");

        cy.env(["keycloak_password"]).then(({ keycloak_password }) => {
            cy.login(
                Cypress.expose("keycloak_support_username"),
                keycloak_password,
                "/support"
            );
        });
    });

    it("Verify patient deceased", () => {
        performSearch("PHN", phnPatientDeceased);

        cy.get("[data-testid=patient-name]").should("be.visible");
        cy.get("[data-testid=patient-dob]").should("be.visible");
        cy.get("[data-testid=patient-phn]").should("be.visible");
        cy.get("[data-testid=patient-hdid]").should("not.exist");
        cy.get("[data-testid=user-banner-feedback-status-warning-message]")
            .should("be.visible")
            .contains("Patient is deceased");
    });

    it("Verify patient not a user", () => {
        performSearch("PHN", phnPatientNotUser);

        cy.get("[data-testid=patient-name]").should("be.visible");
        cy.get("[data-testid=patient-dob]").should("be.visible");
        cy.get("[data-testid=patient-phn]").should("be.visible");
        cy.get("[data-testid=patient-hdid]").should("not.exist");
        cy.get(
            "[data-testid=user-banner-feedback-status-warning-message]"
        ).should("not.exist");
    });
});
