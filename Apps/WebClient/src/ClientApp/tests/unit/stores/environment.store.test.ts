import { describe, expect, it } from "@jest/globals";

import {
    environments,
    environmentsOf,
    isEnvironmentId,
} from "@/config/environments";

describe("environments", () => {
    it("has a banner name for all but Production", () => {
        expect(environments.map((e) => e.banner)).toEqual([
            "Local Development",
            "Development",
            "Test",
            undefined,
        ]);
    });

    it("lists environments in the selector's order, whatever order they're asked for in", () => {
        expect(environmentsOf(["prod", "test"]).map((e) => e.id)).toEqual([
            "test",
            "prod",
        ]);
        expect(isEnvironmentId("test")).toBe(true);
        expect(isEnvironmentId("staging")).toBe(false);
    });
});
