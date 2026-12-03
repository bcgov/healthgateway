import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { services } from "@/services/container";
import { useAuthStore } from "@/stores/auth.store";
import { configFixture, fakeAuth, resetStores } from "@/test/fixtures";
import { render, unmount } from "@/test/ui";
import { LoginCallbackView } from "@/views/auth/LoginCallbackView";

describe("LoginCallbackView", () => {
    afterEach(async () => {
        await unmount();
        jest.restoreAllMocks();
        resetStores();
    });

    it("completes the sign-in here", async () => {
        services.initialize(configFixture, fakeAuth());
        const signIn = jest.fn(async () => undefined);
        useAuthStore.setState({ signIn });
        await render(<LoginCallbackView />);
        expect(signIn).toHaveBeenCalled();
    });
});
