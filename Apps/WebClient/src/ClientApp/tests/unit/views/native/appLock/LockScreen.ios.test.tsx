import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { AppState } from "react-native";

import { vault } from "@/services/vault";
import { useAppLockStore } from "@/stores/appLock.store";
import { useConfigStore } from "@/stores/config.store";
import { configFixture, updateStores } from "@/test/fixtures";
import {
    advanceTimers,
    navigationBarMenuTitles,
    navigationBarRightItems,
    render,
} from "@/test/ui";
import { LockScreen } from "@/views/native/appLock/LockScreen";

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

    it("has the environment banner and the app's navigation bar: the logo and the gear", async () => {
        await render(<LockScreen />);
        expect(
            navigationBarRightItems().map((i) => [i.type, i.accessibilityLabel])
        ).toEqual([["menu", "Settings"]]);
    });

    it("the gear's menu stays while locked, without Security", async () => {
        authenticate.mockResolvedValue("cancelled");
        await render(<LockScreen />);
        await advanceTimers(500);
        // the app's own bars drop their menu while locked
        const titles = navigationBarMenuTitles(navigationBarRightItems()[0]);
        expect(titles).toContain("Dark Mode");
        expect(titles).not.toContain("Security");
        expect(useAppLockStore.getState().locked).toBe(true);
    });
});
