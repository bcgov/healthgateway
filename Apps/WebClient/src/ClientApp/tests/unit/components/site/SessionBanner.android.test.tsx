import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { AccessibilityInfo } from "react-native";

import { SessionBanner } from "@/components/site/SessionBanner";
import { services } from "@/services/container";
import { useConnectivityStore } from "@/stores/connectivity.store";
import { resetRouter } from "@/test/expoRouterMock";
import {
    configFixture,
    fakeAuth,
    resetStores,
    updateStores,
} from "@/test/fixtures";
import { render, screen } from "@/test/ui";

describe("SessionBanner", () => {
    beforeEach(() => {
        resetRouter("/timeline");
        services.initialize(configFixture, fakeAuth());
        useConnectivityStore.setState({
            isOnline: true,
            sessionStatus: "live",
            savedAt: undefined,
        });
    });

    afterEach(() => {
        updateStores(() =>
            useConnectivityStore.setState({
                isOnline: true,
                serviceUnavailable: false,
                sessionStatus: "live",
                savedAt: undefined,
            })
        );
        resetStores();
    });

    it("the banners are assertive live regions: the reader hears them as they appear", async () => {
        const say = jest
            .spyOn(AccessibilityInfo, "announceForAccessibility")
            .mockImplementation(() => undefined);
        useConnectivityStore.setState({ isOnline: false });
        await render(<SessionBanner />);
        expect(
            screen.getByTestId("offlineBanner").props.accessibilityLiveRegion
        ).toBe("assertive");
        expect(say).not.toHaveBeenCalled();
        say.mockRestore();
    });
});
