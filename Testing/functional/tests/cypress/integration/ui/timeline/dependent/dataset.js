import { Dataset } from "../../../../support/constants";
import {
    configureFakeSettings,
    fakeLogin,
    useFakeEnvironment,
} from "../../../../support/functions/fakeEnvironment";
import { stubImmunizations } from "../../../../support/functions/immunization";
import { setupStandardFixtures } from "../../../../support/functions/intercept";

// Runs against the SPA alone: fixture configuration, fake Keycloak, every API call stubbed.
useFakeEnvironment();

const dependentHdid = "645645767756756767";
const dependentTimelinePath = `/dependents/${dependentHdid}/timeline`;

const supportedDependentDatasets = [
    Dataset.ClinicalDocument,
    Dataset.Covid19TestResult,
    Dataset.Immunization,
    Dataset.DiagnosticImaging,
];

function toPascalCase(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function setupDependentFixture() {
    cy.intercept("GET", "**/UserProfile/*/Dependent*", {
        fixture: "UserProfileService/dependent.json",
    }).as("getDependentFixture");
}

function setupEnabledDatasetFixtures() {
    cy.intercept("GET", "**/ClinicalDocument/*", {
        fixture: "ClinicalDocumentService/clinicalDocument.json",
    }).as("getDependentClinicalDocuments");
    cy.intercept("GET", "**/Laboratory/Covid19Orders*", {
        fixture: "LaboratoryService/covid19Orders.json",
    }).as("getDependentCovid19Orders");
    stubImmunizations("ImmunizationService/dependentImmunization.json", {
        alias: "getDependentImmunizations",
        version: 2,
    });
    cy.intercept("GET", "**/PatientData/*?patientDataTypes=*", {
        fixture: "PatientData/allTimelineData.json",
    }).as("getDependentPatientData");
}

function loginToDependentTimeline() {
    fakeLogin(dependentTimelinePath);
    cy.wait("@getDependentFixture");
}

describe("Dependent Timeline Datasets", () => {
    beforeEach(() => {
        setupStandardFixtures();
        setupDependentFixture();
    });

    it("Displays globally enabled datasets when no dependent override disables them", () => {
        // Dependent timelines inherit globally enabled datasets unless a
        // dependents.datasets entry explicitly disables one.
        configureFakeSettings({
            datasets: supportedDependentDatasets.map((name) => ({
                name,
                enabled: true,
            })),
            dependents: {
                enabled: true,
                timelineEnabled: true,
            },
        });
        setupEnabledDatasetFixtures();

        loginToDependentTimeline();
        cy.wait([
            "@getDependentClinicalDocuments",
            "@getDependentCovid19Orders",
            "@getDependentImmunizations",
            "@getDependentPatientData",
        ]);
        cy.checkTimelineHasLoaded();

        // Dataset rendering is checked here; generic filter behavior is covered
        // by the UI filter suite and does not need to be repeated per dataset.
        supportedDependentDatasets.forEach((dataset) => {
            cy.get(`[data-testid=${dataset.toLowerCase()}Title]`).should(
                "be.visible"
            );
        });

        cy.get("[data-testid=filterDropdown]").click();
        supportedDependentDatasets.forEach((dataset) => {
            cy.get(`[data-testid=${toPascalCase(dataset)}-filter]`).should(
                "exist"
            );
        });
    });

    supportedDependentDatasets.forEach((dataset) => {
        it(`Hides ${dataset} on the dependent timeline when it is globally disabled`, () => {
            configureFakeSettings({
                datasets: [{ name: dataset, enabled: false }],
                dependents: {
                    enabled: true,
                    timelineEnabled: true,
                },
            });

            loginToDependentTimeline();
            cy.checkTimelineHasLoaded();

            cy.get("[data-testid=filterDropdown]").should("not.exist");
            cy.get(`[data-testid=${dataset.toLowerCase()}Title]`).should(
                "not.exist"
            );
        });

        it(`Hides ${dataset} on the dependent timeline when the dependent override disables it`, () => {
            configureFakeSettings({
                datasets: [{ name: dataset, enabled: true }],
                dependents: {
                    enabled: true,
                    timelineEnabled: true,
                    datasets: [{ name: dataset, enabled: false }],
                },
            });

            loginToDependentTimeline();
            cy.checkTimelineHasLoaded();

            cy.get("[data-testid=filterDropdown]").should("not.exist");
            cy.get(`[data-testid=${dataset.toLowerCase()}Title]`).should(
                "not.exist"
            );
        });
    });
});
