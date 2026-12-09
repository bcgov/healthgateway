import {
    configureFakeSettings,
    fakeLogin,
    useFakeEnvironment,
} from "../../../support/functions/fakeEnvironment";
import {
    applyTimelineFilters,
    cancelTimelineFilters,
    openTimelineFilters,
    selectTimelineFilters,
    testDatasetTimelineFiltering,
    timelineFilterDefinitions,
    verifyTimelineFilterSelection,
} from "../../../support/functions/filter";
import { stubImmunizations } from "../../../support/functions/immunization";
import { setupStandardFixtures } from "../../../support/functions/intercept";

// Runs against the SPA alone: fixture configuration, fake Keycloak, every API call stubbed.
useFakeEnvironment();

describe("Filters", () => {
    function testFilteredResultAlerts(filter, alert) {
        cy.get(`[data-testid=${alert}]`).should("not.exist");

        cy.get("[data-testid=filterDropdown]").click();
        cy.get(`[data-testid=${filter}-filter]`).click();
        cy.get("[data-testid=btnFilterApply]").click();
        cy.get("[data-testid=btnFilterApply]").should("not.exist");

        cy.get(`[data-testid=${alert}]`).should("be.visible");

        cy.get("[data-testid=filterDropdown]").click();
        cy.get("[data-testid=HealthVisit-filter]").click();
        cy.get("[data-testid=btnFilterApply]").click();

        cy.get(`[data-testid=${alert}]`).should("not.exist");
    }

    beforeEach(() => {
        // 2 records
        cy.intercept("GET", "**/ClinicalDocument/*", {
            fixture: "ClinicalDocumentService/clinicalDocument.json",
        });
        // 9 records
        stubImmunizations("ImmunizationService/immunization.json");
        // 23 records
        cy.intercept("GET", "**/Encounter/*", {
            fixture: "EncounterService/encounters.json",
        });
        // 3 records
        cy.intercept("GET", "**/PatientData/*?patientDataTypes=*", {
            fixture: "PatientData/allTimelineData.json",
        });
        configureFakeSettings({
            datasets: [
                {
                    name: "clinicalDocument",
                    enabled: true,
                },
                {
                    name: "healthVisit",
                    enabled: true,
                },
                {
                    name: "immunization",
                    enabled: true,
                },
                {
                    name: "diagnosticImaging",
                    enabled: true,
                },
                {
                    name: "bcCancerScreening",
                    enabled: true,
                },
            ],
        });

        setupStandardFixtures();

        fakeLogin("/timeline");
        cy.checkTimelineHasLoaded();
    });

    it("Verify filtered record count", () => {
        const totalRecordsUnfiltered = 37;
        const pageSize = 25;
        const expectedFilterCounts = {
            clinicalDocument: 2,
            healthVisit: 23,
            immunization: 9,
            diagnosticImaging: 2,
            bcCancerScreening: 1,
        };
        const recordDisplayMessage = (lower, upper, total) =>
            `Displaying ${lower} to ${upper} out of ${total} records`;

        cy.get("[data-testid=timeline-record-count]").contains(
            recordDisplayMessage(1, pageSize, totalRecordsUnfiltered)
        );

        cy.get("[data-testid=filterDropdown]").click();
        Object.entries(expectedFilterCounts).forEach(([dataset, count]) => {
            cy.get(timelineFilterDefinitions[dataset].countSelector).contains(
                count
            );
        });
        cy.get("[data-testid=Immunization-filter]").click();
        cy.get("[data-testid=btnFilterApply]").click();

        cy.get("[data-testid=immunizationTitle]").should("be.visible");

        cy.get("[data-testid=timeline-record-count]").contains(
            recordDisplayMessage(1, 9, 9)
        );

        cy.contains("[data-testid=filter-label]", "Immunizations").within(
            () => {
                cy.get(".v-chip__close").click();
            }
        );

        cy.get("[data-testid=timeline-record-count]").contains(
            recordDisplayMessage(1, pageSize, totalRecordsUnfiltered)
        );

        cy.get("[data-testid=filterDropdown]").click();
        cy.get("[data-testid=filterStartDateInput] input")
            .clear()
            .focus()
            .type("2022-JUN-09");
        cy.get("[data-testid=filterEndDateInput] input")
            .clear()
            .focus()
            .type("2022-JUN-09");
        cy.get("[data-testid=btnFilterApply]").focus().click();

        cy.contains(
            "[data-testid=filter-label]",
            "From 2022-Jun-09 To 2022-Jun-09"
        );

        cy.get("[data-testid=noTimelineEntriesText]").should("be.visible");

        cy.get("[data-testid=clear-filters-button]").click();
        cy.get("[data-testid=timeline-record-count]").contains(
            recordDisplayMessage(1, pageSize, totalRecordsUnfiltered)
        );

        cy.get("[data-testid=filterDropdown]").click();
        cy.get("[data-testid=filterStartDateInput] input")
            .clear()
            .focus()
            .type("2013-SEP-20");
        cy.get("[data-testid=filterEndDateInput] input")
            .clear()
            .focus()
            .type("2013-SEP-20");
        cy.get("[data-testid=btnFilterApply]").focus().click();

        cy.contains(
            "[data-testid=filter-label]",
            "From 2013-Sep-20 To 2013-Sep-20"
        );
        cy.get("[data-testid=noTimelineEntriesText]").should("not.exist");
        cy.contains("[data-testid=immunizationTitle]", "2013-Sep-20").should(
            "be.visible"
        );
    });

    [
        "clinicalDocument",
        "healthVisit",
        "immunization",
        "diagnosticImaging",
        "bcCancerScreening",
    ].forEach((dataset) => {
        it(`Filters the timeline to ${timelineFilterDefinitions[dataset].label}`, () => {
            testDatasetTimelineFiltering(dataset);
        });
    });

    it("Verify cancelling discards pending filter selections", () => {
        const datasets = [
            "clinicalDocument",
            "healthVisit",
            "immunization",
            "diagnosticImaging",
            "bcCancerScreening",
        ];

        // Applying without selecting a type keeps the timeline unfiltered.
        openTimelineFilters();
        verifyTimelineFilterSelection(datasets, false);
        applyTimelineFilters();

        openTimelineFilters();
        selectTimelineFilters(datasets);
        verifyTimelineFilterSelection(datasets, true);
        cancelTimelineFilters();

        // Reopening the dialog proves Cancel did not change the active filter.
        openTimelineFilters();
        verifyTimelineFilterSelection(datasets, false);
        cancelTimelineFilters();
    });

    it("Verify immunization text filtering", () => {
        // The fixture includes COVID and Polio in different immunization fields.
        ["COVID", "Polio"].forEach((filterText) => {
            openTimelineFilters();
            cy.get("[data-testid=filterTextInput]").type(filterText);
            applyTimelineFilters();
            cy.get("[data-testid=immunizationTitle]").should("be.visible");
            cy.get("[data-testid=clear-filters-button]").click();
        });

        // A unique value verifies the empty-results path without relying on dates.
        openTimelineFilters();
        cy.get("[data-testid=filterTextInput]").type(
            "no-data-should-match-this-unique-string"
        );
        applyTimelineFilters();
        cy.get("[data-testid=noTimelineEntriesText]").should("be.visible");
    });

    it(`Verify health visit alert appears when the health visit filter is the only active filter`, () => {
        testFilteredResultAlerts("HealthVisit", "timeline-health-visit-alert");
    });

    it(`Verify immunization alert appears when the immunization filter is the only active filter`, () => {
        testFilteredResultAlerts("Immunization", "timeline-immunization-alert");
    });

    it(`Verify clinical document alert appears when the clinical document filter is the only active filter`, () => {
        testFilteredResultAlerts(
            "ClinicalDocument",
            "timeline-clinical-document-alert"
        );
    });

    it(`Verify diagnostic imaging alert appears when the diagnostic imaging filter is the only active filter`, () => {
        testFilteredResultAlerts(
            "DiagnosticImaging",
            "timeline-diagnostic-imaging-alert"
        );
    });

    it(`Verify cancer screening alert appears when the cancer screening filter is the only active filter`, () => {
        testFilteredResultAlerts(
            "BcCancerScreening",
            "timeline-cancer-screening-alert"
        );
    });

    it("Verify filter labels wrap before Clear All on a narrow screen", () => {
        cy.viewport(400, 800);
        openTimelineFilters();
        cy.get("[data-testid=filterTextInput]").type(
            "a keyword much too long to fit on one line beside Clear All"
        );
        cy.get("[data-testid=BcCancerScreening-filter]").click();
        applyTimelineFilters();

        cy.get("[data-testid=filter-label]").should("have.length", 2);
        cy.get("[data-testid=clear-filters-button]").then(($clear) => {
            const clearLeft = $clear[0].getBoundingClientRect().left;
            cy.get("[data-testid=filter-label]").each(($label) => {
                expect($label[0].getBoundingClientRect().right).to.be.lessThan(
                    clearLeft
                );
            });
        });
    });
});

describe("Describe Filters when all datasets blocked", () => {
    beforeEach(() => {
        configureFakeSettings({
            datasets: [
                {
                    name: "clinicalDocument",
                    enabled: true,
                },
                {
                    name: "covid19TestResult",
                    enabled: true,
                },
                {
                    name: "healthVisit",
                    enabled: true,
                },
                {
                    name: "hospitalVisit",
                    enabled: true,
                },
                {
                    name: "immunization",
                    enabled: true,
                },
                {
                    name: "labResult",
                    enabled: true,
                },
                {
                    name: "medication",
                    enabled: true,
                },
                {
                    name: "note",
                    enabled: true,
                },
                {
                    name: "specialAuthorityRequest",
                    enabled: true,
                },
                {
                    name: "diagnosticImaging",
                    enabled: true,
                },
            ],
        });

        setupStandardFixtures({
            userProfileFixture:
                "UserProfileService/userProfileMultipleDatasetsBlocked.json",
        });

        fakeLogin("/timeline");
        cy.checkTimelineHasLoaded();
    });

    it("Validate Filter Counts and Error Message", () => {
        cy.get("[data-testid=filterDropdown]").should("not.exist");
        cy.get("[data-testid=errorBanner]")
            .should("be.visible")
            .contains(
                "Multiple records are unavailable at this time. Please try again later."
            );
    });
});

describe("Describe Filters when clinical doc dataset is blocked but immunization dataset is not", () => {
    beforeEach(() => {
        configureFakeSettings({
            datasets: [
                {
                    name: "clinicalDocument",
                    enabled: true,
                },
                {
                    name: "immunization",
                    enabled: true,
                },
            ],
        });

        setupStandardFixtures({
            userProfileFixture:
                "UserProfileService/userProfileClinicalDocDatasetBlocked.json",
        });

        stubImmunizations("ImmunizationService/immunization.json");

        fakeLogin("/timeline");
        cy.checkTimelineHasLoaded();
    });

    it("Validate Filter Counts and Error Message", () => {
        const expectedImmunizationCount = 9;
        const expectedClinicalDocCount = 0;
        cy.get("[data-testid=filterDropdown]").click();

        cy.get("[data-testid=ImmunizationCount]")
            .should("be.visible")
            .contains(expectedImmunizationCount);
        cy.get("[data-testid=ClinicalDocumentCount]")
            .should("be.visible")
            .contains(expectedClinicalDocCount);

        cy.get("[data-testid=MedicationCount]").should("not.exist");
        cy.get("[data-testid=LabResultCount]").should("not.exist");
        cy.get("[data-testid=Covid19TestResultCount]").should("not.exist");
        cy.get("[data-testid=HealthVisitCount]").should("not.exist");
        cy.get("[data-testid=NoteCount]").should("not.exist");
        cy.get("[data-testid=SpecialAuthorityRequestCount]").should(
            "not.exist"
        );
        cy.get("[data-testid=HospitalVisitCount]").should("not.exist");
        cy.get("[data-testid=DiagnosticImagingCount]").should("not.exist");

        cy.get("[data-testid=btnFilterCancel]").click();

        cy.get("[data-testid=errorBanner]")
            .should("be.visible")
            .contains(
                "Clinical Documents are unavailable at this time. Please try again later."
            );
    });
});
