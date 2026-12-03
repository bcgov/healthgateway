import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    jest,
} from "@jest/globals";
import { Platform } from "react-native";

import { Path } from "@/constants/path";
import { services } from "@/services/container";
import { useConfigStore } from "@/stores/config.store";
import { setBreakpoint } from "@/test/breakpointMock";
import { resetRouter, router } from "@/test/expoRouterMock";
import { configFixture, resetStores, signInRegistered } from "@/test/fixtures";
import { press, render, screen, textOf } from "@/test/ui";
import { LandingView } from "@/views/public/landing/LandingView";

describe("LandingView", () => {
    beforeEach(() => {
        resetRouter(Path.Root);
        setBreakpoint(390);
        useConfigStore.setState({ config: configFixture, status: "loaded" });
        jest.spyOn(services.tracking, "trackEvent").mockImplementation(
            () => undefined
        );
    });

    afterEach(() => {
        resetStores();
        jest.restoreAllMocks();
    });

    it("keeps the heading and the way in on every platform", async () => {
        await render(<LandingView />);
        expect(
            screen.getByText("Access your health information online")
        ).toBeTruthy();
        await press(screen.getByTestId("btnLogin"));
        expect(router.push).toHaveBeenCalledWith(Path.Login);
        await press(screen.getByTestId("btnStart"));
        // native: /registration needs a login, which then returns there
        expect(router.push).toHaveBeenCalledWith(
            Platform.OS === "web"
                ? Path.Registration
                : {
                      pathname: Path.Login,
                      params: { redirect: Path.Registration },
                  }
        );
    });

    describe("the login button's label", () => {
        const keycloak = {
            id: "KeyCloak",
            name: "KeyCloak",
            icon: "user-secret",
            hint: "",
            disabled: false,
        };
        const bcsc = configFixture.identityProviders[0];
        /** The list this platform counts: native's is under webClient.mobile.authentication, web's at the top level. */
        const withProviders = (
            providers: typeof configFixture.identityProviders
        ) => {
            const mobile = configFixture.webClient.mobile!;
            useConfigStore.setState({
                status: "loaded",
                config:
                    Platform.OS === "web"
                        ? { ...configFixture, identityProviders: providers }
                        : {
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
            });
        };
        const label = () => textOf(screen.getByTestId("btnLogin"));

        it("one provider: names it", async () => {
            withProviders([keycloak]);
            await render(<LandingView />);
            expect(label()).toBe("Log in with KeyCloak");
        });

        it("a choice of providers: just Log in", async () => {
            withProviders([keycloak, bcsc]);
            await render(<LandingView />);
            expect(label()).toBe("Log in");
        });

        it("disabled providers are not a choice", async () => {
            withProviders([{ ...keycloak, disabled: true }, bcsc]);
            await render(<LandingView />);
            expect(label()).toBe("Log in with BC Services Card");
        });
    });

    it("ends at the Register line on native; web keeps the web client's sections", async () => {
        await render(<LandingView />);
        const sections = [
            screen.queryByTestId("access-links-header"),
            screen.queryByText("Find your health records"),
            screen.queryByTestId("health-services-links-header"),
        ];
        for (const section of sections) {
            if (Platform.OS === "web") {
                expect(section).toBeTruthy();
            } else {
                expect(section).toBeNull();
            }
        }
    });

    it("hides the sign-in row once signed in", async () => {
        signInRegistered();
        await render(<LandingView />);
        expect(screen.queryByTestId("btnLogin")).toBeNull();
    });
});
