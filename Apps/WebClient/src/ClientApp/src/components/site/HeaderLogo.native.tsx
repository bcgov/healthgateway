import { Pressable, View } from "react-native";

import HgLogo from "@/assets/images/gov/hg-logo-rev.svg";
import HgLogoDark from "@/assets/images/gov/hg-logo-rev-dark.svg";
import { useColorScheme } from "@/hooks/useTheme";
import { decorativeProps } from "@/utils/decorative";
import { hrefProps } from "@/utils/hrefProps";

import { useLogoLink } from "./useLogoLink";

// The artwork's own bounds in both logo files (whose viewBox has a wide empty margin): cropped to them, the logo fills
// the bar's height, so "Health Gateway" is about the size of the breadcrumbs' text (16px) rather than 70% of it.
const ARTWORK = { x: 140, y: 145, width: 2150, height: 530 };
const LOGO_HEIGHT = 38; // fits iOS's 44pt navigation bar; the same on Android's taller bar, so the text matches
const LOGO_WIDTH = Math.round((LOGO_HEIGHT * ARTWORK.width) / ARTWORK.height);
const VIEW_BOX = `${ARTWORK.x} ${ARTWORK.y} ${ARTWORK.width} ${ARTWORK.height}`;

const ITEM_HEIGHT = 44; // iOS's navigation bar, for the logo to centre in

// decorative: `HeaderLogo`'s link names it, and the screens over the app name the app in their own text
function HeaderLogoImage() {
    // Dark variant: the navy wordmark, crest text and mountains become pale blue (docs/theming.md).
    const Logo = useColorScheme() === "dark" ? HgLogoDark : HgLogo;
    return (
        <Logo
            width={LOGO_WIDTH}
            height={LOGO_HEIGHT}
            viewBox={VIEW_BOX}
            preserveAspectRatio="xMinYMid meet"
            {...decorativeProps()}
            style={{ width: LOGO_WIDTH, height: LOGO_HEIGHT }}
        />
    );
}

/**
 * Renders the Health Gateway logo as the link home, as in the web header, for a navigation bar with no title or back
 * button (`useNativeStackOptions`).
 */
export function HeaderLogo() {
    const logo = useLogoLink();
    return (
        <Pressable
            testID="headerLogo"
            accessibilityRole="link"
            accessibilityLabel="Go to Health Gateway home page"
            {...hrefProps(logo.destination)}
            onPress={(event) => {
                event.preventDefault();
                logo.follow();
            }}
            hitSlop={4}
            style={{ height: ITEM_HEIGHT, justifyContent: "center" }}
        >
            <HeaderLogoImage />
        </Pressable>
    );
}

/**
 * Renders the logo, not as a link, for the bar of a screen that covers the app (`OverAppScreen`: the intro, the lock
 * screen, Update required), as the app's pages are behind it.
 */
export function StaticHeaderLogo() {
    return (
        <View
            testID="headerLogo"
            style={{ height: ITEM_HEIGHT, justifyContent: "center" }}
        >
            <HeaderLogoImage />
        </View>
    );
}
