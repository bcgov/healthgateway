import { useFonts } from "expo-font";
import { useEffect } from "react";
import { Appearance, View } from "react-native";

import {
    useAppLockLifecycle,
    useDeviceSecurityNotice,
} from "@/hooks/useAppLock";
import { useThemePreference } from "@/hooks/useTheme";
import { logLegacyCleanup } from "@/services/legacyCleanup";
import { selectUpdateRequired, useConfigStore } from "@/stores/config.store";
import {
    selectOnboardingPending,
    useOnboardingStore,
} from "@/stores/onboarding.store";
import { fontAssets } from "@/theme";
import { LockGate, LockScreen } from "@/views/native/appLock/LockScreen";
import { OnboardingView } from "@/views/native/onboarding/OnboardingView";
import { SplashView } from "@/views/native/splash/SplashView";

import { RootLayoutShell } from "./RootLayout.shared";

// the cleanup of the old apps' data ran before JavaScript started; this only logs what it did
void logLegacyCleanup();

/** Native root layout: the app behind the lock screen and the onboarding, under a twin of the launch screen at start. */
export default function RootLayout() {
    // the TTFs load before the first render
    const [fontsLoaded] = useFonts(fontAssets);
    const onboardingPending = useOnboardingStore(selectOnboardingPending);
    const updateRequired = useConfigStore(selectUpdateRequired);
    useAppLockLifecycle();
    useDeviceSecurityNotice();
    // system chrome (tab bar, alerts, keyboard) follows the in-app appearance choice, not only the OS
    const preference = useThemePreference();
    useEffect(() => {
        Appearance.setColorScheme(
            preference === "system" ? "unspecified" : preference
        );
    }, [preference]);

    return (
        <RootLayoutShell
            fontsLoaded={fontsLoaded}
            // a React twin of the launch screen covers the hand-off from the native splash
            splash={<SplashView />}
            wrapApp={(app) => (
                <LockGate covered={onboardingPending || updateRequired}>
                    {app}
                </LockGate>
            )}
            overlay={
                onboardingPending && !updateRequired ? (
                    <View className="absolute inset-0 z-50 bg-background">
                        <OnboardingView />
                    </View>
                ) : (
                    <LockScreen />
                )
            }
        />
    );
}
