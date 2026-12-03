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
import { useConnectivityStore } from "@/stores/connectivity.store";
import { resetRouter } from "@/test/expoRouterMock";
import {
    configFixture,
    fakeAuth,
    resetStores,
    signInRegistered,
    updateStores,
} from "@/test/fixtures";
import { render, screen, unmount } from "@/test/ui";
import { ServicesView } from "@/views/private/services/ServicesView";

describe("pages without a connection", () => {
    beforeEach(() => {
        resetRouter("/services");
        services.initialize(configFixture, fakeAuth());
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        signInRegistered();
    });

    afterEach(async () => {
        await unmount();
        updateStores(() =>
            useConnectivityStore.setState({
                isOnline: true,
                serviceUnavailable: false,
                syncPill: false,
                sessionStatus: "live",
            })
        );
        jest.restoreAllMocks();
        resetStores();
    });

    it("shows no notice", async () => {
        jest.spyOn(services.report, "generateReport");
        await render(<ServicesView />);
        expect(screen.queryByTestId("servicesOfflineNotice")).toBeNull();
    });
});
