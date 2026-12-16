import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Linking } from "react-native";

import { PLAY_STORE_URL } from "@/config/storeListings";
import { useConfigStore } from "@/stores/config.store";
import { configFixture, updateStores } from "@/test/fixtures";
import {
    composeLabelOf,
    composeTestIdOf,
    navigationBarRightButtons,
    press,
    render,
    screen,
} from "@/test/ui";
import {
    UpdateRequiredLanding,
    UpdateRequiredView,
} from "@/views/errors/UpdateRequiredView";

jest.mock("expo-secure-store", () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));
// this build is 57; the configuration below asks for 300
jest.mock("expo-constants", () => ({
    __esModule: true,
    default: { expoConfig: { version: "3.0.0", extra: { build: 57 } } },
}));

const requireUpdate = () =>
    useConfigStore.setState({
        config: {
            ...configFixture,
            webClient: {
                ...configFixture.webClient,
                mobile: {
                    ...configFixture.webClient.mobile,
                    minimumBuild: 300,
                },
            },
        },
        status: "loaded",
    });

afterEach(() => {
    jest.restoreAllMocks();
    updateStores(() =>
        useConfigStore.setState({ config: undefined, status: "idle" })
    );
});

describe("UpdateRequiredView", () => {
    it("Update opens this platform's store listing", async () => {
        const openURL = jest
            .spyOn(Linking, "openURL")
            .mockResolvedValue(undefined);
        await render(<UpdateRequiredView />);
        await press(screen.getByTestId("updateRequiredButton"));
        expect(openURL).toHaveBeenCalledWith(PLAY_STORE_URL);
        expect(screen.getByText("Update required")).toBeTruthy();
    });
});

describe("UpdateRequiredLanding", () => {
    it("the landing page's text and the app's navigation bar, with no way in", async () => {
        // the app's own bars drop their menu while an update is required; this bar is over the app, so keeps it
        requireUpdate();
        await render(<UpdateRequiredLanding />);
        const buttons = navigationBarRightButtons();
        expect(buttons.map(composeTestIdOf)).toEqual(["settingsMenuBtn"]);
        expect(composeLabelOf(buttons[0])).toBe("Settings");
    });
});
