import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { Alert } from "react-native";

import { Path } from "@/constants/path";
import { services } from "@/services/container";
import { useAppLockStore } from "@/stores/appLock.store";
import { useConfigStore } from "@/stores/config.store";
import { resetRouter, router } from "@/test/expoRouterMock";
import {
    configFixture,
    fakeAuth,
    resetStores,
    updateStores,
} from "@/test/fixtures";
import { inAct, render, screen, waitFor } from "@/test/ui";
import { LoginView } from "@/views/auth/LoginView";
import { LOGIN_FAILED_MESSAGE } from "@/views/auth/useProviderSignIn";

const withProviders = (providers: typeof configFixture.identityProviders) => {
    const mobile = configFixture.webClient.mobile!;
    useConfigStore.setState({
        config: {
            ...configFixture,
            webClient: {
                ...configFixture.webClient,
                mobile: {
                    ...mobile,
                    authentication: {
                        ...mobile.authentication,
                        identityProviders: providers,
                    },
                },
            },
        },
        status: "loaded",
    });
};

const failedAlert = () => {
    const alert = jest.mocked(Alert.alert);
    expect(alert).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = alert.mock.calls[0];
    expect(title).toBe("Unable to log in");
    expect(message).toBe(LOGIN_FAILED_MESSAGE);
    return (buttons ?? []) as { text: string; onPress: () => void }[];
};
const button = (
    buttons: { text: string; onPress: () => void }[],
    text: string
) => buttons.find((b) => b.text === text)!;

describe("LoginView provider rules (LoginView.vue port)", () => {
    let auth: ReturnType<typeof fakeAuth>;
    beforeEach(() => {
        auth = fakeAuth();
        // signIn never settles, like the web redirect; the view stays on the loading state
        (auth.signIn as jest.Mock).mockImplementation(
            () => new Promise(() => undefined)
        );
        services.initialize(configFixture, auth);
        resetRouter("/login");
    });
    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("under the lock nothing starts, until it lifts", async () => {
        withProviders([configFixture.identityProviders[0]]);
        // a launch on this page with a sealed login: the provider's sheet must not open over the lock screen
        useAppLockStore.setState({ locked: true });
        await render(<LoginView />);
        expect(auth.signIn).not.toHaveBeenCalled();

        // the sealed login turned out to be gone: now the login starts
        updateStores(() => useAppLockStore.setState({ locked: false }));
        await waitFor(() => expect(auth.signIn).toHaveBeenCalledTimes(1));
        useAppLockStore.setState({ locked: false });
    });

    it("one provider, cancelled: back to the landing page", async () => {
        withProviders([configFixture.identityProviders[0]]);
        const cancelled = new Error("cancelled");
        cancelled.name = "AuthCancelledError";
        jest.mocked(router.replace).mockClear();
        jest.mocked(auth.signIn).mockRejectedValue(cancelled);
        await render(<LoginView />);
        expect(router.replace).toHaveBeenCalledWith(Path.Root);
    });

    it("one provider, failed: the platform alert, not an error on the page", async () => {
        jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
        withProviders([configFixture.identityProviders[0]]);
        jest.mocked(router.replace).mockClear();
        jest.mocked(auth.signIn).mockRejectedValue(new Error("boom"));
        await render(<LoginView />);
        failedAlert();
        expect(screen.queryByText(LOGIN_FAILED_MESSAGE)).toBeNull();
        expect(router.replace).not.toHaveBeenCalled();
    });

    it("one provider, failed, Try again: starts the same provider again", async () => {
        jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
        withProviders([configFixture.identityProviders[0]]);
        jest.mocked(auth.signIn)
            .mockRejectedValueOnce(new Error("boom"))
            .mockReturnValue(new Promise(() => undefined));
        await render(<LoginView />);
        await inAct(() => button(failedAlert(), "Try again").onPress());
        expect(auth.signIn).toHaveBeenCalledTimes(2);
        expect(auth.signIn).toHaveBeenLastCalledWith(
            "/home",
            configFixture.identityProviders[0].hint
        );
    });

    it("one provider, failed, Cancel: back to the landing page", async () => {
        jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
        withProviders([configFixture.identityProviders[0]]);
        jest.mocked(router.replace).mockClear();
        jest.mocked(auth.signIn).mockRejectedValue(new Error("boom"));
        await render(<LoginView />);
        await inAct(() => button(failedAlert(), "Cancel").onPress());
        expect(router.replace).toHaveBeenCalledWith(Path.Root);
    });
});
