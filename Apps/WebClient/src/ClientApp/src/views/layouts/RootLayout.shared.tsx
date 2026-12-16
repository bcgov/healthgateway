import "@/global.css";

import { usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Announcer } from "@/components/common/Announcer";
import { NewTabHint } from "@/components/common/ExternalLink";
import { AppShell } from "@/components/site/AppShell";
import { LoadingOverlay, LoadingScope } from "@/components/site/LoadingOverlay";
import { AppErrorType } from "@/constants/errorType";
import { Path } from "@/constants/path";
import { useRouteGuard } from "@/hooks/useRouteGuard";
import { useSessionRecovery } from "@/hooks/useSessionRecovery";
import { useColorScheme, useThemeVars } from "@/hooks/useTheme";
import { isTooManyRequestsError } from "@/models/errors";
import { RootNavigator } from "@/navigation/RootNavigator";
import { logger } from "@/services/logger";
import { useAuthStore } from "@/stores/auth.store";
import { bootstrap } from "@/stores/bootstrap";
import { selectUpdateRequired, useConfigStore } from "@/stores/config.store";
import { useEnvironmentStore } from "@/stores/environment.store";
import { useLoadingStore } from "@/stores/loading.store";
import { registerDevStores } from "@/utils/devStores";
import { AppErrorView } from "@/views/errors/AppErrorView";
import {
    UpdateRequiredLanding,
    UpdateRequiredView,
} from "@/views/errors/UpdateRequiredView";

// once, when the first root layout loads
registerDevStores();
SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ fade: true, duration: 300 });

type BootState =
    | { status: "booting" }
    | { status: "ready" }
    | { status: "error"; type: AppErrorType };

/** The parts of the root layout (`RootLayout.web.tsx` and `RootLayout.native.tsx`) that differ by platform. */
export interface RootLayoutShellProps {
    /** The fonts the first render needs have loaded. */
    fontsLoaded: boolean;
    /** Shown until the configuration and the fonts have loaded. */
    splash: ReactNode;
    /** Wraps the app's pages (defaults to showing them as they are). */
    wrapApp?: (app: ReactNode) => ReactNode;
    /** Drawn over everything, the update dialog included, once the app has started. */
    overlay?: ReactNode;
}

const showApp = (app: ReactNode) => app;

/**
 * Starts the app and shows it: the splash until the configuration and fonts load, then the app's pages, or the update
 * required landing or the error page instead.
 */
export function RootLayoutShell({
    fontsLoaded,
    splash,
    wrapApp = showApp,
    overlay,
}: RootLayoutShellProps) {
    const pathname = usePathname();
    const [boot, setBoot] = useState<BootState>({ status: "booting" });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let cancelled = false;
        bootstrap(pathname)
            .then(
                (newest) => newest && !cancelled && setBoot({ status: "ready" })
            )
            .catch((error) => {
                logger.error(
                    "An error occurred while initializing the app",
                    error
                );
                if (!cancelled) {
                    setBoot({
                        status: "error",
                        type: isTooManyRequestsError(error)
                            ? AppErrorType.TooManyRequests
                            : AppErrorType.General,
                    });
                }
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt]);

    const ready = fontsLoaded && boot.status !== "booting";
    useEffect(() => {
        if (ready) {
            SplashScreen.hide();
        }
    }, [ready]);

    const retry = useCallback(() => {
        setBoot({ status: "booting" });
        setAttempt((a) => a + 1);
    }, []);
    // Environment Selector: bootstraps again behind the loading overlay. The routes stay mounted; remounting restarts at Home.
    const environmentRestarts = useEnvironmentStore((s) => s.restarts);
    useEffect(() => {
        if (environmentRestarts === 0) {
            return;
        }
        const { show, hide } = useLoadingStore.getState();
        show("environment");
        bootstrap(Path.Root)
            .then((newest) => newest && setBoot({ status: "ready" }))
            .catch((error: unknown) => {
                logger.error("Could not switch environment", error);
                setBoot({ status: "error", type: AppErrorType.General });
            })
            .finally(() => hide("environment"));
    }, [environmentRestarts]);
    const updateRequired = useConfigStore(selectUpdateRequired);
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    useRouteGuard(boot.status === "ready" && !updateRequired);
    useSessionRecovery();
    const scheme = useColorScheme();
    const themeVars = useThemeVars();

    return (
        // Native gestures anywhere in the app: the dependent tab swipes and the drawer's swipe to close
        <GestureHandlerRootView style={{ flex: 1 }}>
            {/* Keyboard height and motion for KeyboardAwareScrollView, as edge-to-edge Android no longer resizes the window */}
            <KeyboardProvider>
                <SafeAreaProvider>
                    {/* Splash is always dark navy; afterwards the bar follows the palette. */}
                    <StatusBar
                        style={ready && scheme === "light" ? "dark" : "light"}
                    />
                    <View style={themeVars} className="flex-1">
                        <LoadingScope>
                            {!ready ? (
                                splash
                            ) : updateRequired && !isAuthenticated ? (
                                // Update required, signed out (start-up stops before sign-in): no page of the app is
                                // mounted, so none can start a login or load anything; the dialog goes over this
                                <View
                                    className="flex-1"
                                    accessibilityElementsHidden
                                    importantForAccessibility="no-hide-descendants"
                                >
                                    <UpdateRequiredLanding />
                                </View>
                            ) : boot.status === "error" && !updateRequired ? (
                                <AppErrorView
                                    type={boot.type}
                                    onRetry={retry}
                                />
                            ) : (
                                // update required while signed in: the user's page stays, under the dialog
                                wrapApp(
                                    <AppShell>
                                        <RootNavigator />
                                    </AppShell>
                                )
                            )}
                        </LoadingScope>
                        <LoadingOverlay />
                        <Announcer />
                        <NewTabHint />
                        {/* Over the loading overlay too. Overlays, so the routes stay mounted: remounting them restarts at Home. */}
                        {/* update required: the dialog, drawn over the page and under the lock screen (UpdateRequiredView) */}
                        {ready && updateRequired ? (
                            <UpdateRequiredView />
                        ) : null}
                        {ready && boot.status === "ready" ? overlay : null}
                    </View>
                </SafeAreaProvider>
            </KeyboardProvider>
        </GestureHandlerRootView>
    );
}
