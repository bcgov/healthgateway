import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { useThemeStore } from "@/stores/theme.store";

/** Holds the next read from storage until told what it found. */
const holdNextRead = () => {
    let found: (value: string | null) => void = () => undefined;
    jest.spyOn(AsyncStorage, "getItem").mockImplementationOnce(
        () =>
            new Promise((resolve) => {
                found = resolve;
            })
    );
    return (value: string | null) => found(value);
};

describe("a slow read from storage does not undo what came after it", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("a theme chosen during hydration stands", async () => {
        const found = holdNextRead();
        const hydrating = useThemeStore.getState().hydrate();
        await useThemeStore.getState().setPreference("dark");
        found("light");
        await hydrating;
        expect(useThemeStore.getState().preference).toBe("dark");
        expect(useThemeStore.getState().hydrated).toBe(true);
    });
});
