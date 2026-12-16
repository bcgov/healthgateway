import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { HealthDataType } from "@/models/patientData";
import { services } from "@/services/container";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetStores, startSignedIn } from "@/test/fixtures";
import { render, screen } from "@/test/ui";
import { ServicesView } from "@/views/private/services/ServicesView";

describe("ServicesView (ServicesView.vue, OrganDonorDetailsCard.vue ports)", () => {
    beforeEach(() => {
        setBreakpoint(1366);
        startSignedIn();
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    // NativeWind classes compile away on web; the native test renderer keeps them
    it("shows the registration as an elevated card with no border or hover (healthgateway d7ab5c429)", async () => {
        jest.spyOn(services.patientData, "getPatientData").mockResolvedValue({
            items: [
                {
                    id: "1",
                    type: HealthDataType.OrganDonorRegistration,
                    status: "Registered",
                    statusMessage:
                        "Your decision about organ donation has been registered.",
                    registrationFileId: "FILE",
                    organDonorRegistrationLinkText: "Update your decision",
                },
            ],
        } as never);
        await render(<ServicesView />);
        const card = screen.getByTestId("organ-donor-registration-card");
        expect(card.props.className).not.toMatch(/\bborder\b|hover:/);
    });
});
