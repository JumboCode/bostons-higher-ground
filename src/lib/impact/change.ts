// Year-over-year change arrows for /impact headline values (#129, Nicole's ask).
// Pure and client-safe; rules are unit-tested in tests/impact-change.test.ts.
//
// Rules
// - Rates (unit "%") change in percentage points ("pts"); counts change in
//   percent ("%"). The label says which.
// - The arrow color says whether the change is good for families, not its
//   direction (chronic absenteeism going down is good).
// - No arrow when either year is missing or suppressed.
// - No arrow for overlapping ACS 5-year estimates: the Census Bureau advises
//   against comparing overlapping periods. Those values show their 5-year range.
// - Privacy (docs/public-impact-data.md): a difference between two published
//   counts can reveal a small group. A change is only shown when both years'
//   groups clear MIN_GROUP_SIZE, never for a count under MIN_GROUP_SIZE, and
//   never when the difference is under MIN_GROUP_SIZE (BHG counts are
//   rounded, so a published difference of 0 or 5 can hide 1-9 families).

import { MIN_GROUP_SIZE } from "@/lib/chart-definitions";

export type GoodDirection = "up" | "down" | "none";

export type ChangeInput = {
    unit: "%" | "count" | "index" | "days";
    goodDirection: GoodDirection;
    /** ACS 5-year estimates never get a year-over-year arrow. */
    estimate?: "acs5";
};

export type YearPoint = {
    value: number | null | undefined;
    /** Size of the group behind the value (students, families...), if known. */
    n?: number | null;
    suppressed?: boolean;
    /** Public aggregates already published by the source (e.g. DESE district rates). */
    publicAggregate?: boolean;
};

export type MetricChange = {
    /** Signed change: points for rates, percent for counts. */
    change: number;
    changeUnit: "pts" | "%";
    /** true = good for families, false = bad, null = neutral / no judgment. */
    changeGood: boolean | null;
};

export type NoChangeReason =
    | "missing"
    | "suppressed"
    | "acs5"
    | "smallGroup"
    | "smallDifference";

const usable = (p: YearPoint | null | undefined) =>
    p != null && p.value != null && Number.isFinite(p.value);

/** Why no arrow is shown, or null when a change may be published. */
export function changeBlockedReason(
    metric: ChangeInput,
    current: YearPoint | null | undefined,
    previous: YearPoint | null | undefined
): NoChangeReason | null {
    if (metric.estimate === "acs5") return "acs5";
    if (current?.suppressed || previous?.suppressed) return "suppressed";
    if (!usable(current) || !usable(previous)) return "missing";
    const cur = current!.value!;
    const prev = previous!.value!;
    for (const p of [current!, previous!]) {
        if (p.n != null && p.n < MIN_GROUP_SIZE) return "smallGroup";
        if (p.n == null && !p.publicAggregate && metric.unit !== "count")
            return "smallGroup"; // unknown group size: fail closed
    }
    if (metric.unit === "count") {
        if (Math.abs(cur) < MIN_GROUP_SIZE || Math.abs(prev) < MIN_GROUP_SIZE)
            return "smallGroup";
        const diff = Math.abs(Math.round(cur) - Math.round(prev));
        // BHG counts are published rounded, so a difference under
        // MIN_GROUP_SIZE (0 included: 58 -> 61 publishes as 60 -> 60) is too
        // coarse to call a change and could hint at a small group.
        if (!current!.publicAggregate && diff < MIN_GROUP_SIZE)
            return "smallDifference";
        if (prev === 0) return "missing";
    }
    return null;
}

/** Year-over-year change, or null when no arrow should be shown. */
export function computeChange(
    metric: ChangeInput,
    current: YearPoint | null | undefined,
    previous: YearPoint | null | undefined
): MetricChange | null {
    if (changeBlockedReason(metric, current, previous)) return null;
    const cur = current!.value!;
    const prev = previous!.value!;
    const isCount = metric.unit === "count";
    const raw = isCount ? ((cur - prev) / Math.abs(prev)) * 100 : cur - prev;
    // Percent change in whole percents; points to one decimal (4.4% vs 3.8%
    // unemployment is "▲ 0.6 pts", not "▲ 1 pts").
    const change = isCount ? Math.round(raw) : Math.round(raw * 10) / 10;
    const changeGood =
        change === 0 || metric.goodDirection === "none"
            ? null
            : (change > 0) === (metric.goodDirection === "up");
    return { change, changeUnit: isCount ? "%" : "pts", changeGood };
}

/** "▲ 5 pts", "▼ 3%", "No change". */
export function formatChange(c: Pick<MetricChange, "change" | "changeUnit">) {
    if (c.change === 0) return c.changeUnit === "pts" ? "No change (0 pts)" : "No change (0%)";
    const arrow = c.change > 0 ? "▲" : "▼";
    const size = Math.abs(c.change);
    return c.changeUnit === "pts" ? `${arrow} ${size} pts` : `${arrow} ${size}%`;
}
