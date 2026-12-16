import { afterEach, describe, expect, it } from "@jest/globals";

import { useWebThemeRoot } from "@/hooks/useTheme";
import { renderHook } from "@/test/ui";
import { palettes, toCssVars } from "@/theme";

describe("useTheme", () => {
    afterEach(() => {
        document.documentElement.removeAttribute("style");
        document.documentElement.className = "";
    });

    it("puts the palette variables, color-scheme and the dark class on <html>", async () => {
        await renderHook(() => useWebThemeRoot("dark"));
        const root = document.documentElement;
        const [name, value] = Object.entries(toCssVars(palettes.dark))[0];
        expect(root.style.getPropertyValue(name)).toBe(value);
        expect(root.style.colorScheme).toBe("dark");
        expect(root.classList.contains("dark")).toBe(true);
        await renderHook(() => useWebThemeRoot("light"));
        expect(root.style.getPropertyValue(name)).toBe(
            toCssVars(palettes.light)[name]
        );
        expect(root.classList.contains("dark")).toBe(false);
    });
});
