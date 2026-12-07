import { Stack } from "expo-router";

import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { PageTitles } from "@/constants/pageTitles";

const titles = { index: PageTitles.Download };

/**
 * Native: the Download tab is a one-page stack, so it gets the navigation bar every tab has: its title, and the account
 * menu (`useNativeStackOptions`). Web: `ReportsLayout.web.tsx`.
 */
export default function ReportsStackLayout() {
    const screenOptions = useNativeStackOptions({ roots: ["index"], titles });
    return <Stack screenOptions={screenOptions} />;
}
