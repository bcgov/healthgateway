import { type ReactNode, useState } from "react";
import {
    Alert,
    Image,
    type ImageSourcePropType,
    Platform,
    Pressable,
    ScrollView,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    AppText,
    BulletList,
    BulletListItem,
    ExternalLink,
    HgButton,
    Icon,
    LogoPlate,
} from "@/components/common";
import { useLocalAuthMethod } from "@/hooks/useAppLock";
import { useThemeColors } from "@/hooks/useTheme";
import type { LocalAuthMethod } from "@/utils/localAuth";

export const methodLabel: Record<LocalAuthMethod, string> = {
    faceId: "Use Face ID",
    touchId: "Use Touch ID",
    biometrics: "Use biometrics",
    passcode: "Use passcode",
    none: "Set up authentication",
};

/** Alerts for a device with no passcode or biometrics enabled. */
function promptDeviceSetup() {
    const [title, message] =
        Platform.OS === "ios"
            ? [
                  "Set up authentication",
                  "To enable this option, open your device's Settings and navigate to Face ID & Passcode or Touch ID & Passcode, depending on your device model.",
              ]
            : [
                  "Set up authentication",
                  "To enable this option, open your device's Settings and navigate to Screen lock under Security, Security & privacy, or Lock screen. The exact location may vary depending on your device.",
              ];
    Alert.alert(title, message, [{ text: "OK" }]);
}

/** Port of LocalAuthPrivacyView.swift + DataSecurityTipsTableViewCell.swift */
function SecurityTips({ onBack }: { onBack: () => void }) {
    const colors = useThemeColors();
    return (
        <ScrollView contentContainerClassName="px-6 pb-6">
            <View className="flex-row items-center min-h-[48px] mt-2">
                <Pressable
                    testID="securityTipsBackBtn"
                    accessibilityRole="button"
                    accessibilityLabel="Back"
                    onPress={onBack}
                    className="w-11 h-11 items-center justify-center -ml-3"
                >
                    <Icon
                        name="chevron-left"
                        size={18}
                        color={colors.primary}
                    />
                </Pressable>
            </View>

            <AppText variant="h3" accessibilityRole="header">
                Authenticate with your device
            </AppText>

            <AppText variant="label" className="mt-4">
                Set up device authentication
            </AppText>
            <BulletList textClassName="text-body-medium" className="mt-2">
                <BulletListItem>
                    Sign in with your BC Services Card less frequently.
                </BulletListItem>
                <BulletListItem>
                    Your health records are saved securely on your device, so
                    you can view them without internet access.
                </BulletListItem>
            </BulletList>

            <AppText variant="label" className="mt-4">
                Skip for now
            </AppText>
            <BulletList textClassName="text-body-medium" className="mt-2">
                <BulletListItem>
                    Use your BC Services Card to sign in whenever your device
                    locks or your session ends.
                </BulletListItem>
                <BulletListItem>
                    Your records will not be saved on your device.
                </BulletListItem>
                <BulletListItem>
                    You can change this later in the app under Settings &gt;
                    Security.
                </BulletListItem>
            </BulletList>

            <View className="h-px bg-border-divider my-6" />

            <AppText variant="body-medium">
                Having trouble? Confirm your device settings. For questions
                about health records access, email{" "}
                <ExternalLink
                    href="mailto:HealthGateway@gov.bc.ca"
                    className="text-body-medium"
                >
                    HealthGateway@gov.bc.ca
                </ExternalLink>
                .
            </AppText>
        </ScrollView>
    );
}

interface Props {
    /** Turns the lock on through the system prompt. Not called while no method is set up. */
    onAuthenticate: () => void;
    busy?: boolean;
    /** "Not now" */
    secondary?: ReactNode;
}

/** Port of LocalAuthView.swift, the full-screen "Protect your personal information" page: the first-launch offer. */
export function LocalAuthPanel({ onAuthenticate, busy, secondary }: Props) {
    const insets = useSafeAreaInsets();
    const method = useLocalAuthMethod();
    const [showTips, setShowTips] = useState(false);

    return (
        <View
            className="flex-1 bg-background"
            // the top inset is OnboardingView's (`OverAppScreen`), above the environment banner
            style={{ paddingBottom: insets.bottom }}
        >
            {showTips ? (
                <SecurityTips onBack={() => setShowTips(false)} />
            ) : (
                <ScrollView contentContainerClassName="grow justify-center px-6 py-6">
                    <AppText variant="h3" accessibilityRole="header">
                        Set up device authentication
                    </AppText>
                    <AppText className="mt-4">
                        Enable device authentication to use your face,
                        fingerprint, or device PIN instead of signing in with
                        your BC Services Card each time.
                    </AppText>
                    {/* opaque white artwork: on a plate in dark mode */}
                    <View className="self-center my-10">
                        <LogoPlate>
                            <Image
                                source={
                                    require("@/assets/images/onboarding/local-auth-icon.png") as ImageSourcePropType
                                }
                                className="w-[200px] h-[180px]"
                                resizeMode="contain"
                                accessibilityIgnoresInvertColors
                            />
                        </LogoPlate>
                    </View>
                    {method ? (
                        <HgButton
                            testID="localAuthBtn"
                            text={methodLabel[method]}
                            uppercase={false}
                            block
                            loading={busy}
                            onPress={
                                method === "none"
                                    ? promptDeviceSetup
                                    : onAuthenticate
                            }
                        />
                    ) : null}
                    {secondary}
                    <HgButton
                        testID="localAuthLearnMoreBtn"
                        text="Learn more about keeping your data secure"
                        variant="link"
                        uppercase={false}
                        className="self-center mt-4"
                        onPress={() => setShowTips(true)}
                    />
                </ScrollView>
            )}
        </View>
    );
}
