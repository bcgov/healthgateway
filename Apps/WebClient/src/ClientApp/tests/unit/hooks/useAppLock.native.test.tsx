import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act } from "react";
import { Alert, AppState, type AppStateStatus } from "react-native";

import {
    useAppLockLifecycle,
    useDeviceSecurityNotice,
    useLocalAuthMethod,
} from "@/hooks/useAppLock";
import { useAppLockStore } from "@/stores/appLock.store";
import { useAuthStore } from "@/stores/auth.store";
import { updateStores } from "@/test/fixtures";
import { advanceTimers, renderHook } from "@/test/ui";
import { getLocalAuthMethod, hasScreenLock } from "@/utils/localAuth";

jest.mock("expo-secure-store", () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));
jest.mock("@/utils/localAuth", () => ({
    getLocalAuthMethod: jest.fn(),
    hasScreenLock: jest.fn(),
}));

const method = jest.mocked(getLocalAuthMethod);
const screenLock = jest.mocked(hasScreenLock);
const DEFAULT_IDLE = 20 * 60 * 1000;
const lockStore = () => useAppLockStore.getState();

describe("useAppLock", () => {
    let listeners: ((state: AppStateStatus) => void)[];
    const emit = (state: AppStateStatus) =>
        act(async () => {
            listeners.forEach((listener) => listener(state));
            await Promise.resolve();
        });

    beforeEach(() => {
        listeners = [];
        method.mockResolvedValue("faceId");
        screenLock.mockResolvedValue(true);
        jest.spyOn(AppState, "addEventListener").mockImplementation(
            (_type, listener) => {
                listeners.push(listener);
                return { remove: jest.fn() };
            }
        );
        useAppLockStore.setState({
            enabled: true,
            locked: false,
            backgroundedAt: undefined,
        });
        useAuthStore.setState({ isAuthenticated: true });
    });

    afterEach(async () => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        updateStores(() => {
            useAppLockStore.setState({
                enabled: false,
                locked: false,
                turnedOffBySystem: undefined,
            });
            useAuthStore.setState({ isAuthenticated: false });
        });
    });

    describe("useAppLockLifecycle", () => {
        it("locks on return after more than the timeout", async () => {
            const now = jest.spyOn(Date, "now");
            await renderHook(() => useAppLockLifecycle());
            now.mockReturnValue(1_000_000);
            await emit("background");
            now.mockReturnValue(1_000_000 + DEFAULT_IDLE + 1);
            await emit("active");
            expect(lockStore().locked).toBe(true);
        });

        it("records when the app left the foreground, for the cold-start check", async () => {
            jest.spyOn(Date, "now").mockReturnValue(1_000_000);
            await renderHook(() => useAppLockLifecycle());
            await emit("background");
            expect(await AsyncStorage.getItem("hg.session.lastActive")).toBe(
                "1000000"
            );
        });

        it("ignores the inactive state a system prompt causes", async () => {
            await renderHook(() => useAppLockLifecycle());
            await emit("inactive");
            await emit("active");
            expect(lockStore().locked).toBe(false);
            expect(lockStore().backgroundedAt).toBeUndefined();
        });

        it("drops the lock shortly after the session ends, not before", async () => {
            jest.useFakeTimers();
            useAppLockStore.setState({ locked: true });
            await renderHook(() => useAppLockLifecycle());
            await advanceTimers(1000);
            expect(lockStore().locked).toBe(true);

            updateStores(() =>
                useAuthStore.setState({ isAuthenticated: false })
            );
            await advanceTimers(200);
            expect(lockStore().locked).toBe(true);
            await advanceTimers(100);
            expect(lockStore().locked).toBe(false);
        });
    });

    describe("the screen lock removed in device settings", () => {
        // turning off runs through several stores and native calls after the event
        const settleAll = () =>
            act(async () => {
                await new Promise((resolve) => setTimeout(resolve, 0));
            });

        it("turns device security off on return to the app", async () => {
            await renderHook(() => useAppLockLifecycle());
            screenLock.mockResolvedValue(false);
            await emit("active");
            await settleAll();
            expect(lockStore().enabled).toBe(false);
            expect(lockStore().turnedOffBySystem).toEqual({
                loginLost: false,
            });
        });

        it("leaves it on when the device could not be asked", async () => {
            await renderHook(() => useAppLockLifecycle());
            screenLock.mockResolvedValue(undefined);
            await emit("active");
            await settleAll();
            expect(lockStore().enabled).toBe(true);
            expect(lockStore().turnedOffBySystem).toBeUndefined();
        });

        it.each([
            [
                "turned off and on again",
                () =>
                    useAppLockStore.setState((s) => ({
                        settingRevision: s.settingRevision + 2,
                    })),
            ],
            [
                "still being changed",
                () => useAppLockStore.setState({ switchingTo: true }),
            ],
        ])(
            "leaves it for the next check when the setting was %s while the device was asked",
            async (_name, change) => {
                let answer: (value: boolean) => void = () => undefined;
                screenLock.mockReturnValue(
                    new Promise<boolean>((resolve) => {
                        answer = resolve;
                    })
                );
                await renderHook(() => useAppLockLifecycle());
                await emit("active");
                change();
                answer(false);
                await settleAll();
                expect(lockStore().enabled).toBe(true);
                expect(lockStore().turnedOffBySystem).toBeUndefined();
                useAppLockStore.setState({ switchingTo: undefined });
            }
        );

        it("leaves it on while the device still has a screen lock", async () => {
            await renderHook(() => useAppLockLifecycle());
            await emit("active");
            await settleAll();
            expect(lockStore().enabled).toBe(true);
            expect(lockStore().turnedOffBySystem).toBeUndefined();
        });

        it("says so once the lock is off, asking for a new login when it went", async () => {
            const alert = jest.spyOn(Alert, "alert").mockReturnValue();
            useAppLockStore.setState({
                locked: true,
                turnedOffBySystem: { loginLost: true },
            });
            await renderHook(() => useDeviceSecurityNotice());
            expect(alert).not.toHaveBeenCalled();

            updateStores(() => useAppLockStore.setState({ locked: false }));
            await settleAll();
            expect(alert).toHaveBeenCalledTimes(1);
            expect(alert.mock.calls[0].slice(0, 2)).toEqual([
                "Device Security turned off",
                "Device Security was turned off because your device's passcode or biometrics changed. Please log in again.",
            ]);
            expect(lockStore().turnedOffBySystem).toBeUndefined();
        });

        it("leaves out the new login when the login stayed", async () => {
            const alert = jest.spyOn(Alert, "alert").mockReturnValue();
            useAppLockStore.setState({
                turnedOffBySystem: { loginLost: false },
            });
            await renderHook(() => useDeviceSecurityNotice());
            expect(alert.mock.calls[0][1]).toBe(
                "Device Security was turned off because your device's passcode or biometrics changed."
            );
        });
    });

    describe("useLocalAuthMethod", () => {
        it("reads the method, and again on return from Settings", async () => {
            const { result } = await renderHook(() => useLocalAuthMethod());
            expect(result.current).toBe("faceId");

            method.mockResolvedValue("touchId");
            await emit("active");
            expect(result.current).toBe("touchId");
        });
    });
});
