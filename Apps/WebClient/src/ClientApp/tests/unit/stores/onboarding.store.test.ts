import { describe, expect, it } from "@jest/globals";

import { getAccessLinks } from "@/constants/accessLinks";
import { onboardingScreens } from "@/constants/onboarding";
import { menuItems } from "@/navigation/menu";

describe("onboarding store", () => {
    it("has one screen per landing page tile, using its text", () => {
        expect(
            onboardingScreens.map(({ type, title, description }) => ({
                type,
                name: title,
                description,
            }))
        ).toEqual(
            getAccessLinks().map(({ type, name, description }) => ({
                type,
                name,
                description,
            }))
        );
        expect(onboardingScreens).toHaveLength(4);
    });

    it("follows the order of the main navigation", () => {
        expect(onboardingScreens.map((s) => s.type)).toEqual([
            "HealthRecords",
            "DependentRecords",
            "HealthServices",
            "RecordsManagement",
        ]);
        expect(
            menuItems
                .map((m) => m.title)
                .filter((t) =>
                    [
                        "Health Records",
                        "Dependents",
                        "Services",
                        "Download",
                    ].includes(t)
                )
        ).toEqual(["Health Records", "Dependents", "Services", "Download"]);
    });
});
