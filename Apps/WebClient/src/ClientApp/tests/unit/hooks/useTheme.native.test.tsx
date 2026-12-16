import { describe, expect, it } from "@jest/globals";

import { useWebThemeRoot } from "@/hooks/useTheme";
import { renderHook } from "@/test/ui";

describe("useTheme", () => {
    it("useWebThemeRoot does nothing", async () => {
        await renderHook(() => useWebThemeRoot("dark"));
        expect(
            typeof document === "undefined" ||
                document.documentElement.style.length === 0
        ).toBe(true);
    });
});
