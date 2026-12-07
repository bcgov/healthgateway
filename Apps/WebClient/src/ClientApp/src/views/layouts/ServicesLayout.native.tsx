import { Stack } from "expo-router";

import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { PageTitles } from "@/constants/pageTitles";

const titles = { index: PageTitles.Services };

/**
 * Native: the Services tab is a one-page stack, so it gets the navigation bar every tab has: its title, and the account
 * menu (`useNativeStackOptions`). Web: `ServicesLayout.web.tsx`.
 */
export default function ServicesStackLayout() {
    const screenOptions = useNativeStackOptions({ roots: ["index"], titles });
    return <Stack screenOptions={screenOptions} />;
}
