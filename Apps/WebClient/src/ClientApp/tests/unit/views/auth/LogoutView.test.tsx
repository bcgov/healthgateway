import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { useAuthStore } from "@/stores/auth.store";
import { resetRouter } from "@/test/expoRouterMock";
import { resetStores } from "@/test/fixtures";
import { render, waitFor } from "@/test/ui";
import { LogoutView } from "@/views/auth/LogoutView";

describe("LogoutView", () => {
    const signOut = jest.fn(async () => undefined);
    beforeEach(() => {
        signOut.mockClear();
        useAuthStore.setState({ signOut });
        resetRouter("/logout");
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("signs out", async () => {
        await render(<LogoutView />);
        await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    });
});
