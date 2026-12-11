import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";

import { onboardingScreens } from "@/constants/onboarding";
import { vault } from "@/services/vault";
import { useAppLockStore } from "@/stores/appLock.store";
import { useOnboardingStore } from "@/stores/onboarding.store";
import { loadConfigWithDarkMode } from "@/test/fixtures";
import {
    navigationBarMenuTitles,
    navigationBarRightItems,
    render,
    screen,
} from "@/test/ui";
import { getLocalAuthMethod } from "@/utils/localAuth";
import { OnboardingView } from "@/views/native/onboarding/OnboardingView";

jest.mock("@/services/vault", () => ({
    vault: {
        unlock: jest.fn(),
        lock: jest.fn(),
        destroy: jest.fn(async () => undefined),
    },
}));
jest.mock("expo-secure-store", () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(async () => undefined),
    deleteItemAsync: jest.fn(),
}));
jest.mock("@/utils/localAuth", () => ({
    getLocalAuthMethod: jest.fn(),
}));

const authenticate = jest.mocked(vault.unlock);
const method = jest.mocked(getLocalAuthMethod);

describe("OnboardingView", () => {
    beforeEach(() => {
        authenticate.mockReset();
        authenticate.mockResolvedValue("unlocked");
        method.mockResolvedValue("faceId");
        useAppLockStore.setState({ enabled: false, authenticating: false });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe("environment banner", () => {
        it.each([
            ["tutorial", onboardingScreens],
            ["security step", []],
        ])(
            "shows only the settings menu in the navigation bar on the %s",
            async (_name, screens) => {
                useOnboardingStore.setState({
                    screens,
                    securityOffered: false,
                });
                await render(<OnboardingView />);
                expect(
                    navigationBarRightItems().map((i) => [
                        i.type,
                        i.accessibilityLabel,
                    ])
                ).toEqual([["menu", "Settings"]]);
            }
        );

        it("the gear leaves out Security, which the intro's own step sets", async () => {
            loadConfigWithDarkMode(true);
            useOnboardingStore.setState({
                screens: onboardingScreens,
                securityOffered: false,
            });
            await render(<OnboardingView />);
            const titles = navigationBarMenuTitles(
                navigationBarRightItems()[0]
            );
            expect(titles).toContain("Dark Mode");
            expect(titles).not.toContain("Security");
        });
    });

    it("tells a device with nothing set up where iOS keeps the passcode settings", async () => {
        method.mockResolvedValue("none");
        useOnboardingStore.setState({ screens: [], securityOffered: false });
        await render(<OnboardingView />);
        expect(
            screen.getByText(
                /navigate to Face ID & Passcode or Touch ID & Passcode/
            )
        ).toBeTruthy();
    });
});
