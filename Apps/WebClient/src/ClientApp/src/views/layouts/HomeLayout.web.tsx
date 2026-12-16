import { Slot } from "expo-router";

// Web has no stack, so no initial route under the page opened (native: `HomeLayout.native.tsx`)
export const unstable_settings = {};

/** Web: flat routes under the shell; the group only shares URLs with the native Home stack. */
export default function HomeStackLayout() {
    return <Slot />;
}
