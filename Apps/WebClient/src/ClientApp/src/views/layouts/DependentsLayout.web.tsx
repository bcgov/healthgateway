import { Slot } from "expo-router";

// Web has no stack, so no initial route under the page opened (native: `DependentsLayout.native.tsx`)
export const unstable_settings = {};

/** Web: flat routes under the shell. */
export default function DependentsStackLayout() {
    return <Slot />;
}
