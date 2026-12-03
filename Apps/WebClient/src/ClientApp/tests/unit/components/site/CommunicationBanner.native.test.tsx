import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { CommunicationBanner } from "@/components/site/CommunicationBanner";
import { Path } from "@/constants/path";
import { type Communication, CommunicationType } from "@/models/communication";
import { services } from "@/services/container";
import { useCommunicationStore } from "@/stores/communication.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter } from "@/test/expoRouterMock";
import { configFixture, fakeAuth, resetStores } from "@/test/fixtures";
import { render, screen, type UiElement, waitFor } from "@/test/ui";

const html =
    '<p>Test Banner - <a href="healthgateway@gov.bc.ca">healthgateway@gov.bc.ca</a></p>';

describe("CommunicationBanner (CommunicationComponent.vue)", () => {
    beforeEach(() => {
        resetRouter(Path.Root);
        services.initialize(configFixture, fakeAuth());
        // what the shell's useCommunicationRetrieval fetched: the banner only shows it
        useCommunicationStore.setState({
            entries: {
                [CommunicationType.Banner]: {
                    communication: {
                        text: html,
                        communicationTypeCode: CommunicationType.Banner,
                    } as Communication,
                    fetchedAt: Date.now(),
                },
            },
        });
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("colours the text and its links like the web client's banner", async () => {
        setBreakpoint(390);
        await render(<CommunicationBanner />);
        await waitFor(() => screen.getByTestId("communicationBanner"));
        // NativeWind classes compile away on web; the native test renderer keeps them
        const classOf = (el: UiElement) =>
            String((el.props as { className?: string }).className);
        const link = screen.getByText("healthgateway@gov.bc.ca");
        expect(classOf(link)).toContain("text-banner-link");
        expect(classOf(screen.getByText(/^Test Banner/))).toContain(
            "text-banner-text"
        );
    });
});
