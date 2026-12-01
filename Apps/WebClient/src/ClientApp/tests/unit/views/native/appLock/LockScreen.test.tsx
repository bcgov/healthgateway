import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { AppState, Platform, Text } from "react-native";

import { AppModal } from "@/components/common/AppModal";
import { vault } from "@/services/vault";
import { useAppLockStore } from "@/stores/appLock.store";
import { useAuthStore } from "@/stores/auth.store";
import { useConfigStore } from "@/stores/config.store";
import { useEnvironmentStore } from "@/stores/environment.store";
import { configFixture, updateStores } from "@/test/fixtures";
import {
    advanceTimers,
    navigationBarMenuTitles,
    navigationBarRightItems,
    press,
    render,
    screen,
} from "@/test/ui";
import { LockGate, LockScreen } from "@/views/native/appLock/LockScreen";

jest.mock("@/services/vault", () => ({
    vault: {
        unlock: jest.fn(),
        lock: jest.fn(),
        destroy: jest.fn(async () => undefined),
    },
}));
jest.mock("expo-secure-store", () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

const authenticate = jest.mocked(vault.unlock);
const isWeb = Platform.OS === "web";

/** Jest's React Native mock records the listener the screen registered. */
const comesToFront = () => {
    const listener = jest.mocked(AppState.addEventListener).mock.lastCall?.[1];
    listener?.("active");
};

describe("LockScreen", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        // undefined in Jest's React Native mock
        AppState.currentState = "active";
        authenticate.mockReset();
        authenticate.mockResolvedValue("unlocked");
        useAppLockStore.setState({ locked: true, authenticating: false });
        // loaded before the lock can show: its button names the only provider
        useConfigStore.setState({ config: configFixture, status: "loaded" });
    });

    afterEach(async () => {
        updateStores(() => {
            useAppLockStore.setState({ locked: false, authenticating: false });
            useConfigStore.setState({ config: undefined, status: "idle" });
        });
        jest.useRealTimers();
    });

    it("shows nothing while unlocked", async () => {
        useAppLockStore.setState({ locked: false });
        await render(<LockScreen />);
        expect(screen.queryByTestId("lockScreen")).toBeNull();
    });

    if (isWeb) {
        it("never locks on web", async () => {
            await render(<LockScreen />);
            await advanceTimers(1000);
            expect(screen.queryByTestId("lockScreen")).toBeNull();
            expect(authenticate).not.toHaveBeenCalled();
        });
        return;
    }

    it("asks by itself shortly after appearing and lifts on success", async () => {
        await render(<LockScreen />);
        expect(screen.getByTestId("lockScreen")).toBeTruthy();
        expect(authenticate).not.toHaveBeenCalled();

        await advanceTimers(500);
        expect(authenticate).toHaveBeenCalledTimes(1);
        expect(useAppLockStore.getState().locked).toBe(false);
        expect(screen.queryByTestId("lockScreen")).toBeNull();
    });

    it("waits until the app is in front to ask", async () => {
        AppState.currentState = "inactive";
        await render(<LockScreen />);
        await advanceTimers(500);
        expect(authenticate).not.toHaveBeenCalled();

        AppState.currentState = "active";
        comesToFront();
        await advanceTimers(500);
        expect(authenticate).toHaveBeenCalledTimes(1);
    });

    it("looks like the landing page, not the Protect page, with no button for the prompt", async () => {
        await render(<LockScreen />);
        expect(
            screen.getByText("Access your health information online")
        ).toBeTruthy();
        expect(screen.getByText("Log in with BC Services Card")).toBeTruthy();
        expect(screen.queryByTestId("localAuthBtn")).toBeNull();
        expect(
            screen.queryByText("Protect your personal information")
        ).toBeNull();
    });

    it("has the environment banner and the app's navigation bar: the logo and the gear", async () => {
        if (isWeb) {
            return;
        }
        updateStores(() =>
            useEnvironmentStore.setState({
                selected: "test",
                effective: "test",
            })
        );
        await render(<LockScreen />);
        expect(screen.getByTestId("environmentBanner")).toBeTruthy();
        expect(screen.getByTestId("overAppScreen")).toBeTruthy();
        expect(screen.getByTestId("headerLogo")).toBeTruthy();
        expect(
            navigationBarRightItems().map((i) => [i.type, i.accessibilityLabel])
        ).toEqual([["menu", "Settings"]]);
        updateStores(() =>
            useEnvironmentStore.setState({
                selected: undefined,
                effective: "local",
            })
        );
    });

    it("the gear's menu stays while locked, without Security", async () => {
        if (isWeb) {
            return;
        }
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);
        // the bar's UIMenu (Jest is iOS); the app's own bars drop theirs while locked
        const titles = navigationBarMenuTitles(navigationBarRightItems()[0]);
        expect(titles).toContain("Dark Mode");
        expect(titles).not.toContain("Security");
        expect(useAppLockStore.getState().locked).toBe(true);
    });

    it("after a failed prompt stays locked and doesn't ask again by itself", async () => {
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);
        expect(useAppLockStore.getState().locked).toBe(true);
        expect(screen.getByTestId("lockLogInAgainBtn")).toBeTruthy();

        // the system prompt closing brings the app back to the front
        comesToFront();
        await advanceTimers(500);
        expect(authenticate).toHaveBeenCalledTimes(1);
    });

    it("the full login asks for the prompt, then signs out first", async () => {
        const signOut = jest.fn(async () => undefined);
        useAuthStore.setState({ signOut });
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);

        // ending the login takes the same prompt as unlocking
        authenticate.mockResolvedValue("unlocked");
        await press(screen.getByTestId("lockLogInAgainBtn"));
        expect(authenticate).toHaveBeenCalledTimes(2);
        expect(signOut).toHaveBeenCalledTimes(1);
        // a tap on this button is a request to log in, unlike a session that just ended
        expect(useAuthStore.getState().loginRequest).toEqual({});
        useAuthStore.setState({ loginRequest: undefined });
    });

    it("the full login does nothing when its prompt is turned down", async () => {
        const signOut = jest.fn(async () => undefined);
        useAuthStore.setState({ signOut });
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);

        await press(screen.getByTestId("lockLogInAgainBtn"));
        expect(authenticate).toHaveBeenCalledTimes(2);
        expect(signOut).not.toHaveBeenCalled();
        expect(useAuthStore.getState().loginRequest).toBeUndefined();
        expect(useAppLockStore.getState().locked).toBe(true);
        // and the button works again
        const { props } = screen.getByTestId("lockLogInAgainBtn") as {
            props: { accessibilityState?: { disabled?: boolean } };
        };
        expect(props.accessibilityState?.disabled).toBeFalsy();
    });

    it("the full login still signs out with no device security left to ask", async () => {
        const signOut = jest.fn(async () => undefined);
        useAuthStore.setState({ signOut });
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);

        // the key went with the device's security: nothing can read the login, so it only goes from the device
        authenticate.mockResolvedValue("keyGone");
        await press(screen.getByTestId("lockLogInAgainBtn"));
        expect(signOut).toHaveBeenCalledTimes(1);
        useAuthStore.setState({ loginRequest: undefined });
    });

    it("the full login does nothing when the prompt could not be shown this time", async () => {
        const signOut = jest.fn(async () => undefined);
        useAuthStore.setState({ signOut });
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);

        // device security is still there: skipping its prompt would end the login for anyone holding the phone
        authenticate.mockResolvedValue("unavailable");
        await press(screen.getByTestId("lockLogInAgainBtn"));
        expect(signOut).not.toHaveBeenCalled();
        expect(useAuthStore.getState().loginRequest).toBeUndefined();
        expect(useAppLockStore.getState().locked).toBe(true);
    });

    it("hides the app from screen readers while locked", async () => {
        await render(
            <LockGate>
                <Text accessibilityLabel="app">app</Text>
            </LockGate>
        );
        expect(screen.queryByText("app")).toBeNull();
        updateStores(() => useAppLockStore.setState({ locked: false }));
        expect(screen.getByText("app")).toBeTruthy();
    });

    it("hides an open modal while locked and brings it back", async () => {
        await render(
            <AppModal visible>
                <Text>open dialog</Text>
            </AppModal>
        );
        expect(screen.queryByText("open dialog")).toBeNull();
        updateStores(() => useAppLockStore.setState({ locked: false }));
        expect(screen.getByText("open dialog")).toBeTruthy();
    });

    it("keeps a modal opened from the lock screen itself shown (overLock)", async () => {
        await render(
            <AppModal visible overLock>
                <Text>lock screen menu</Text>
            </AppModal>
        );
        expect(screen.getByText("lock screen menu")).toBeTruthy();
    });
});
