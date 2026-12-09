import { Stack } from "expo-router";

import { useNativeStackOptions } from "@/components/site/useNativeStackOptions";
import { PageTitles } from "@/constants/pageTitles";

const titles = { index: PageTitles.Services };

/** Renders the Services tab as a one-page stack, so it gets the navigation bar every tab has. */
export default function ServicesStackLayout() {
    const screenOptions = useNativeStackOptions({ roots: ["index"], titles });
    return <Stack screenOptions={screenOptions} />;
}
