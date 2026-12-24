import { describe, expect, it } from "@jest/globals";
import { DateTime } from "luxon";

import type { Dependent } from "@/models/dependent";
import { useConfigStore } from "@/stores/config.store";
import { configFixture } from "@/test/fixtures";
import {
    defaultDependentImmunizationDelayHours,
    isDependentPending,
    selectDependentImmunizationDelayHours,
} from "@/utils/dependentPending";

describe("isDependentPending", () => {
    const now = DateTime.fromISO("2026-12-23T12:00:00Z");
    const addedHoursAgo = (hours: number, minutes = 0): Dependent =>
        ({
            creationDateTime: now.minus({ hours, minutes }).toUTC().toISO(),
        }) as Dependent;

    it("is pending just after the dependent was added", () => {
        expect(isDependentPending(addedHoursAgo(0), 24, now)).toBe(true);
    });

    it("is pending one minute before the delay has passed", () => {
        expect(isDependentPending(addedHoursAgo(23, 59), 24, now)).toBe(true);
    });

    it("is not pending once the delay has passed", () => {
        expect(isDependentPending(addedHoursAgo(24), 24, now)).toBe(false);
        expect(isDependentPending(addedHoursAgo(48), 24, now)).toBe(false);
    });

    it("is not pending without a creation date", () => {
        expect(isDependentPending({} as Dependent, 24, now)).toBe(false);
    });

    it("is not pending when the delay is 0", () => {
        expect(isDependentPending(addedHoursAgo(0), 0, now)).toBe(false);
    });
});

describe("selectDependentImmunizationDelayHours", () => {
    it("returns the configured hours", () => {
        useConfigStore.setState({
            config: {
                ...configFixture,
                webClient: {
                    ...configFixture.webClient,
                    dependentImmunizationDelayHours: 48,
                },
            },
            status: "loaded",
        });
        expect(
            selectDependentImmunizationDelayHours(useConfigStore.getState())
        ).toBe(48);
    });

    it("returns the default when the setting is missing", () => {
        useConfigStore.setState({
            config: {
                ...configFixture,
                webClient: {
                    ...configFixture.webClient,
                    dependentImmunizationDelayHours: undefined,
                },
            },
            status: "loaded",
        });
        expect(
            selectDependentImmunizationDelayHours(useConfigStore.getState())
        ).toBe(defaultDependentImmunizationDelayHours);
        expect(defaultDependentImmunizationDelayHours).toBe(24);
    });

    it("returns the default when the configuration has not loaded", () => {
        useConfigStore.setState({ config: undefined, status: "idle" });
        expect(
            selectDependentImmunizationDelayHours(useConfigStore.getState())
        ).toBe(24);
    });
});
