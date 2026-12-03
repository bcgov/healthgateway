import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { services } from "@/services/container";
import { useConfigStore } from "@/stores/config.store";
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
import { advanceTimers, press, render, screen } from "@/test/ui";
import { ReportsComponent } from "@/views/private/reports/ReportsComponent";

function useDatasets(datasets: string[]) {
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
                            datasets: [],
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
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("the panel stays shown for its transition after Cancel", async () => {
        await render(<ReportsComponent hdid="HDID" />);
        await selectMedications();
        await press(screen.getByTestId("advanced-btn"));
        const panel =
            screen.getByTestId("clear-btn").parentElement!.parentElement!;
        const display = () => getComputedStyle(panel).display;
        jest.useFakeTimers();
        try {
            await press(screen.getByTestId("clear-btn"));
            expect(display()).not.toBe("none");
            await advanceTimers(300);
            expect(display()).toBe("none");
        } finally {
            jest.useRealTimers();
        }
    });
});
