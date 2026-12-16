import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

import { Path } from "@/constants/path";
import { services } from "@/services/container";
import { useConfigStore } from "@/stores/config.store";
import { resetRouter } from "@/test/expoRouterMock";
import { configFixture, fakeAuth, resetStores } from "@/test/fixtures";
import { render, screen, unmount } from "@/test/ui";
import { LogoutCompleteView } from "@/views/auth/LogoutCompleteView";

describe("LogoutCompleteView", () => {
    beforeEach(() => {
        resetRouter(Path.LogoutComplete);
        services.initialize(configFixture, fakeAuth());
        useConfigStore.setState({ config: configFixture, status: "loaded" });
    });

    afterEach(async () => {
        await unmount();
        resetStores();
    });

    it("leaves logging in to the header", async () => {
        await render(<LogoutCompleteView />);
        expect(screen.queryByTestId("logoutCompleteLoginBtn")).toBeNull();
    });
});
