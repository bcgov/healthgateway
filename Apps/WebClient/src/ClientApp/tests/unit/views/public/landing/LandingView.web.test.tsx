import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { Path } from "@/constants/path";
import { services } from "@/services/container";
import { useConfigStore } from "@/stores/config.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter } from "@/test/expoRouterMock";
import { configFixture, resetStores } from "@/test/fixtures";
import { render, screen } from "@/test/ui";
import { LandingView } from "@/views/public/landing/LandingView";

describe("LandingView", () => {
    beforeEach(() => {
        resetRouter(Path.Root);
        setBreakpoint(390);
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        jest.spyOn(services.tracking, "trackEvent").mockImplementation(
            () => undefined
        );
    });

    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    // TEMPORARY, with `cypressOrder`: goes back to the navigation order after full Cypress validation
    it("shows the access tiles in the web client's order", async () => {
        await render(<LandingView />);
        expect(
            screen
                .getAllByTestId(/^mobile-access-card-(?!carousel)/)
                .map((card) =>
                    card
                        .getAttribute("data-testid")
                        ?.replace("mobile-access-card-", "")
                )
        ).toEqual([
            "HealthRecords",
            "DependentRecords",
            "RecordsManagement",
            "HealthServices",
        ]);
    });

    // the box takes the shape; the image fills it, so it cannot take the PNG's own height
    it("sizes the finding-records illustration like v-img max-width 300: the PNG's 303 by 251 shape", async () => {
        setBreakpoint(1366);
        await render(<LandingView />);
        const image = screen.getByLabelText("Illustration for finding records");
        const img = image.style;
        expect([img.width, img.height]).toEqual(["100%", "100%"]);
        const box = image.parentElement!.style;
        expect(box.maxWidth).toBe("300px");
        expect(box.width).toBe("100%");
        expect(box.height).toBe("");
    });
});
