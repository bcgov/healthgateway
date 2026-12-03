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
import {
    parentOf,
    render,
    screen,
    styleOf,
    type UiElement,
    waitFor,
} from "@/test/ui";

const html =
    '<p>Test Banner - <a href="healthgateway@gov.bc.ca">healthgateway@gov.bc.ca</a></p>';

// the end padding of the box around the banner's text (v-banner-text)
function textEndPadding(el: UiElement): string | undefined {
    for (let node = parentOf(el); node; node = parentOf(node)) {
        const padding = styleOf(node, "paddingRight");
        if (padding !== undefined) {
            return padding;
        }
    }
    return undefined;
}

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

    it("fetches nothing itself: the shell's useCommunicationRetrieval does", async () => {
        const getActive = jest.spyOn(services.communication, "getActive");
        setBreakpoint(1366);
        await render(<CommunicationBanner />);
        expect(screen.getByTestId("communicationBanner")).toBeTruthy();
        expect(getActive).not.toHaveBeenCalled();
    });

    it("keeps v-banner-text's 90px end padding on a wide window", async () => {
        setBreakpoint(1366);
        await render(<CommunicationBanner />);
        const banner = await waitFor(() =>
            screen.getByTestId("communicationBanner")
        );
        expect(textEndPadding(banner)).toBe("90px");
    });

    it("uses the stacked banner's 36px below Vuetify's lg breakpoint", async () => {
        setBreakpoint(1279);
        await render(<CommunicationBanner />);
        const banner = await waitFor(() =>
            screen.getByTestId("communicationBanner")
        );
        expect(textEndPadding(banner)).toBe("36px");
    });
});
