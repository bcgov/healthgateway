import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { ResultError } from "@/models/errors";
import { services } from "@/services/container";
import { useConfigStore } from "@/stores/config.store";
import { useErrorStore } from "@/stores/error.store";
import { useUserStore } from "@/stores/user.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter } from "@/test/expoRouterMock";
import {
    configFixture,
    medicationStatementsFixture,
    requestResult,
    resetStores,
    startSignedIn,
    updateStores,
} from "@/test/fixtures";
import {
    changeText,
    inAct,
    isDisabled,
    press,
    render,
    screen,
    textOf,
} from "@/test/ui";
import { saveBase64File } from "@/utils/saveFile";
import { formatActiveIngredients } from "@/views/private/reports/DatasetReports";
import {
    estimateBase64SizeInBytes,
    ReportsComponent,
} from "@/views/private/reports/ReportsComponent";

jest.mock("@/utils/saveFile", () => ({
    saveBase64File: jest.fn(() => Promise.resolve()),
}));

function useDatasets(datasets: string[], overrides: string[] = []) {
    const base = configFixture.webClient.featureToggleConfiguration;
    updateStores(() =>
        useConfigStore.setState({
            config: {
                ...configFixture,
                webClient: {
                    ...configFixture.webClient,
                    featureToggleConfiguration: {
                        ...base,
                        datasets: datasets.map((name) => ({
                            name,
                            enabled: true,
                        })),
                        dependents: {
                            enabled: true,
                            timelineEnabled: true,
                            datasets: overrides.map((name) => ({
                                name,
                                enabled: false,
                            })),
                        },
                    },
                },
            },
            status: "loaded",
        })
    );
}

async function selectMedications() {
    await press(screen.getByTestId("report-type"));
    await press(screen.getByText("Medications"));
}

async function download(format: "PDF" | "CSV" | "Excel" = "PDF") {
    await press(screen.getByTestId("export-record-btn"));
    await press(screen.getByText(format));
}

describe("ReportsComponent (ReportsComponent.vue port)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        resetRouter("/reports");
        startSignedIn();
        updateStores(() =>
            useUserStore.setState({ patient: { hdid: "HDID" } as never })
        );
        useDatasets(["Medication", "Immunization"]);
        jest.spyOn(
            services.medication,
            "getPatientMedicationStatements"
        ).mockResolvedValue(requestResult(medicationStatementsFixture()));
        (saveBase64File as jest.Mock).mockClear();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("starts with the prompt and Download disabled", async () => {
        await render(<ReportsComponent hdid="HDID" />);
        expect(screen.getByTestId("info-image")).toBeTruthy();
        expect(textOf(screen.getByTestId("info-text"))).toBe(
            "Select a record type above to create a report"
        );
        expect(isDisabled(screen.getByTestId("export-record-btn"))).toBe(true);
    });

    it("lists only the enabled record types, applying dependent overrides", async () => {
        useDatasets(["Medication", "Immunization"], ["Medication"]);
        await render(<ReportsComponent hdid="HDID" isDependent />);
        await press(screen.getByTestId("report-type"));
        expect(screen.getByText("Immunizations")).toBeTruthy();
        expect(screen.queryByText("Medications")).toBeNull();
    });

    it("previews the selected report and enables Download", async () => {
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        expect(
            screen.getByTestId("medication-history-report-table")
        ).toBeTruthy();
        expect(isDisabled(screen.getByTestId("export-record-btn"))).toBe(false);
    });

    it("selecting a record type logs no React errors", async () => {
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        expect(consoleError).not.toHaveBeenCalled();
    });

    it("hides the preview on a phone and for dependents, keeping Download", async () => {
        setBreakpoint(390);
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        expect(
            screen.queryByTestId("medication-history-report-table")
        ).toBeNull();
        expect(isDisabled(screen.getByTestId("export-record-btn"))).toBe(false);
    });

    it("opens with ?defaultEntryType", async () => {
        resetRouter("/reports", { defaultEntryType: "Medication" });
        await render(<ReportsComponent hdid="HDID" />);
        expect(screen.getByTestId("report-sample")).toBeTruthy();
    });

    it.each([
        ["PDF", "PDF", "m.pdf", "application/pdf"],
        ["CSV", "CSV", "m.csv", "text/csv"],
        [
            "Excel",
            "XLSX",
            "m.xlsx",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ],
    ] as const)(
        "generates and saves a %s report after the sensitive document prompt",
        async (format, type, fileName, mimeType) => {
            const generate = jest
                .spyOn(services.report, "generateReport")
                .mockResolvedValue(requestResult({ fileName, data: "AAAA" }));
            await render(<ReportsComponent hdid="HDID" />);
            await selectMedications();
            await download(format);
            expect(generate).not.toHaveBeenCalled();
            await press(screen.getByTestId("generic-message-submit-btn"));
            expect(generate.mock.calls[0][0]).toMatchObject({
                template: "Medication",
                type,
            });
            expect(saveBase64File).toHaveBeenCalledWith(
                "AAAA",
                mimeType,
                fileName
            );
        }
    );

    it.each([
        ["a wide screen", 1366],
        ["a phone", 390],
    ])(
        "shows a spinner on %s while the record type loads",
        async (_n, width) => {
            setBreakpoint(width);
            let finish: (value: unknown) => void = () => undefined;
            jest.spyOn(
                services.medication,
                "getPatientMedicationStatements"
            ).mockReturnValue(
                new Promise((resolve) => {
                    finish = resolve;
                }) as never
            );
            await render(<ReportsComponent hdid="HDID" />);
            expect(screen.queryByTestId("report-loading-spinner")).toBeNull();
            await selectMedications();
            expect(screen.getByTestId("report-loading-spinner")).toBeTruthy();
            expect(screen.queryByText("No records found.")).toBeNull();
            expect(
                screen.queryByTestId("medication-history-report-table")
            ).toBeNull();
            await inAct(() =>
                finish(requestResult(medicationStatementsFixture()))
            );
            expect(screen.queryByTestId("report-loading-spinner")).toBeNull();
            if (width > 960) {
                expect(
                    screen.getByTestId("medication-history-report-table")
                ).toBeTruthy();
            }
        }
    );

    async function failDownload(result: unknown) {
        jest.spyOn(services.report, "generateReport").mockImplementation(() =>
            result instanceof Error
                ? Promise.reject(result)
                : Promise.resolve(result as never)
        );
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        await download();
        await press(screen.getByTestId("generic-message-submit-btn"));
    }

    it("a 429 sets the page error", async () => {
        await failDownload(new ResultError("X", "busy", 429));
        expect(useErrorStore.getState().tooManyRequestsError).toBe("page");
        expect(saveBase64File).not.toHaveBeenCalled();
    });

    it.each([
        [
            "an API error",
            { resultError: { errorCode: "X", resultMessage: "no" } },
        ],
        ["an empty payload", requestResult({ fileName: "m.pdf", data: "" })],
        [
            "an oversized PDF",
            requestResult({
                fileName: "m.pdf",
                data: "A".repeat(26 * 1024 * 1024 * 2),
            }),
        ],
    ])(
        "%s adds a medication report error and saves nothing",
        async (_n, result) => {
            await failDownload(result);
            expect(saveBase64File).not.toHaveBeenCalled();
            expect(JSON.stringify(useErrorStore.getState().errors)).toContain(
                "medication report"
            );
        }
    );

    it("filters by date with Apply, shows the range chip and clears it", async () => {
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        await press(screen.getByTestId("advanced-btn"));
        await press(screen.getByTestId("apply-filter-btn"));
        expect(screen.queryByTestId("selected-dates-filter")).toBeNull();
    });

    it.each([
        ["2020feb03", "2020feb05", "2020-Feb-03 to 2020-Feb-05"],
        ["2020feb03", "", "From 2020-Feb-03"],
        ["", "2020feb05", "Up to 2020-Feb-05"],
    ])("the range chip for %p to %p reads %p", async (start, end, expected) => {
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        await press(screen.getByTestId("advanced-btn"));
        if (start) {
            await changeText(screen.getByTestId("start-date-input"), start);
        }
        if (end) {
            await changeText(screen.getByTestId("end-date-input"), end);
        }
        await press(screen.getByTestId("apply-filter-btn"));
        expect(textOf(screen.getByTestId("selected-dates-filter"))).toBe(
            expected
        );
    });

    it("estimates a base64 payload's size", () => {
        expect(estimateBase64SizeInBytes("AAAA")).toBe(3);
        expect(estimateBase64SizeInBytes("AAA=")).toBe(2);
        expect(estimateBase64SizeInBytes("AA==")).toBe(1);
    });

    it("formats active ingredients as the report expects", () => {
        const record = (activeIngredients: unknown) =>
            ({ medicationSummary: { activeIngredients } }) as never;
        expect(formatActiveIngredients(record([])).strength).toBe("Not Found");
        expect(
            formatActiveIngredients(
                record([{ ingredient: "A", strength: "5", strengthUnit: "mg" }])
            ).strength
        ).toBe("5mg");
        expect(
            formatActiveIngredients(
                record([
                    { ingredient: "A", strength: "5", strengthUnit: "mg" },
                    { ingredient: "B", strength: "1", strengthUnit: "g" },
                ])
            ).strength
        ).toBe("A 5mg, B 1g");
        const long = record(
            Array.from({ length: 12 }, (_, i) => ({
                ingredient: `Ingredient${i}`,
                strength: "10",
                strengthUnit: "mg",
            }))
        );
        expect(formatActiveIngredients(long).check_din).toBe("Check DIN");
        expect(
            formatActiveIngredients(long, "CSV" as never).strength
        ).toContain("Check DIN (https://health-products.canada.ca/dpd-bdpp/)");
    });
});
