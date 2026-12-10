import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";

import { clearStoredSession } from "@/services/auth/storedSession";
import { services } from "@/services/container";
import { removeLegacyData } from "@/services/legacyCleanup";
import { describeError, logger } from "@/services/logger";
import { useAppLockStore } from "@/stores/appLock.store";
import { useAuthStore } from "@/stores/auth.store";
import { useCommunicationStore } from "@/stores/communication.store";
import { useOnboardingStore } from "@/stores/onboarding.store";
import { useThemeStore } from "@/stores/theme.store";
import { useTimelineStore } from "@/stores/timeline.store";
import { clearSavedFiles } from "@/utils/saveFile";

/**
 * Back to a fresh install: signs out (removing the tokens), forgets the app lock, and clears everything saved on the
 * device, the old Health Gateway apps' data included. Onboarding is reloaded last because it covers the screen; `leavePage` moves off any signed-in page beneath it.
 * Rejects, before anything else is cleared, when the stored login could not be deleted: the next start would restore it.
 */
export async function resetApp(leavePage: () => void): Promise<void> {
    // the app may never have started, on an environment that is down: the stored tokens still go
    if (services.isInitialized) {
        await useAuthStore.getState().signOut();
    }
    // an environment switch is a reset too: the next environment's banner may differ
    useCommunicationStore.getState().reset();
    await clearStoredSession();
    leavePage();
    // sign-out keeps the search and filters; the next login, maybe on another environment, starts without them
    useTimelineStore.getState().reset();
    await useAppLockStore.getState().reset();
    // sign-out clears the exported files, but it is skipped when the app never started
    await clearSavedFiles();
    // what the old Health Gateway apps left, where the launch's cleanup could not delete it
    await removeLegacyData();
    try {
        await AsyncStorage.clear();
    } catch (error) {
        logger.warn(`Could not clear saved data: ${describeError(error)}`);
    }
    useThemeStore.setState({ preference: "light" });
    await useOnboardingStore.getState().hydrate(false);
}

/**
 * Runs a Reset App or an environment switch (a reset too) from a button: a failure is logged and the user is told, as
 * the app was not reset.
 */
export function runReset(reset: () => Promise<void>): void {
    reset().catch((error: unknown) => {
        logger.warn(`Reset App stopped: ${describeError(error)}`);
        Alert.alert(
            "Reset failed",
            "The app could not be reset. Please try again."
        );
    });
}
