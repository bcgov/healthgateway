import { jest } from "@jest/globals";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

const actual = jest.requireActual<typeof import("@/hooks/useBreakpoint")>(
    "@/hooks/useBreakpoint"
);

const breakpoint = {
    width: 1366,
    xs: false,
    smAndDown: false,
    mdAndUp: true,
    lgAndUp: true,
    isMobile: false,
    inlineEntryDetails: true,
    titleInHeader: false,
};
let overridden = false;

const listeners = new Set<() => void>();
let version = 0;
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/**
 * Sets what `useBreakpoint()` returns for the rest of the test file; until it is called, the real hook reads the window.
 * Mounted components re-render, as they do when the real window changes, so wrap a call made after render in
 * `updateStores`. `height` matters only to `inlineEntryDetails` on native; by default the window is taller than it is wide.
 */
export function setBreakpoint(width: number, height = Math.max(width, 900)) {
    overridden = true;
    breakpoint.width = width;
    breakpoint.xs = width < 600;
    breakpoint.smAndDown = width < 960;
    breakpoint.mdAndUp = width >= 960;
    breakpoint.lgAndUp = width >= 1280;
    breakpoint.isMobile = width < 960;
    breakpoint.inlineEntryDetails =
        width >= 960 ||
        (Platform.OS !== "web" && Math.min(width, height) >= 600);
    breakpoint.titleInHeader = Platform.OS !== "web" && width < 960;
    version += 1;
    listeners.forEach((listener) => listener());
}

/** Every test's `useBreakpoint` (jest.setup.js): the real one, or what `setBreakpoint` last set. */
export const useBreakpoint = () => {
    useSyncExternalStore(subscribe, () => version);
    const real = actual.useBreakpoint();
    return overridden ? { ...breakpoint } : real;
};
