import { DateTime } from "luxon";

import type { Dependent } from "@/models/dependent";
import { selectWebConfig } from "@/stores/config.store";
import { fromIso } from "@/utils/dateUtil";

/** The server's default: PHSA needs this long to process a newly added dependent. */
export const defaultDependentImmunizationDelayHours = 24;

/**
 * Reads the hours to wait after a dependent is added before fetching their immunizations.
 * @param s The configuration store's state.
 * @returns The configured hours, or the default when the configuration has not loaded or does not have the setting.
 */
export const selectDependentImmunizationDelayHours = (
    s: Parameters<typeof selectWebConfig>[0]
): number =>
    selectWebConfig(s)?.dependentImmunizationDelayHours ??
    defaultDependentImmunizationDelayHours;

/**
 * Whether a dependent was added too recently for PHSA to have their immunizations.
 * @param dependent The dependent.
 * @param delayHours The hours to wait after the dependent was added; 0 turns the wait off.
 * @param now The time to compare with (defaults to the current time).
 * @returns True while fewer than `delayHours` hours have passed since the dependent was added.
 */
export const isDependentPending = (
    dependent: Dependent,
    delayHours: number,
    now: DateTime = DateTime.now()
): boolean => {
    if (delayHours <= 0 || !dependent.creationDateTime) {
        return false;
    }
    const hoursSinceAdded = now.diff(
        fromIso(dependent.creationDateTime),
        "hours"
    ).hours;
    return hoursSinceAdded < delayHours;
};
