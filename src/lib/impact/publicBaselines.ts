// Reads the checked-in public baseline snapshot (#129).
// Refresh with: node --import tsx scripts/refresh-public-baselines.ts
// Each value keeps its own source year so the page can say "MCAS 2025" when
// the selected year has not been published yet.

import snapshotJson from "./data/public-baselines.json";

export type SnapshotGeo =
    | "Boston"
    | "Massachusetts"
    | "Roxbury"
    | "Dorchester"
    | "Mattapan"
    | "all";

export type SnapshotPoint = {
    geo: SnapshotGeo | string;
    year: number;
    value: number;
    n?: number;
    label: string;
    range?: string;
};

export type SnapshotSeries = {
    title: string;
    unit: "%" | "count";
    sourceUrl: string;
    points: SnapshotPoint[];
};

export type PublicSnapshot = {
    version: number;
    retrieved: string;
    series: Record<string, SnapshotSeries>;
};

export const PUBLIC_SNAPSHOT = snapshotJson as PublicSnapshot;

export type SeriesId =
    | "dese.mcasEla38"
    | "dese.mcasMath38"
    | "dese.chronicAbsence"
    | "dese.graduation4yr"
    | "dese.collegeByMarch"
    | "dese.homelessStudents"
    | "der.unemployment"
    | "acs.homeownership"
    | "acs.poverty"
    | "acs.householdsUnder25k"
    | "acs.uninsured"
    | "acs.bachelorsPlus";

/** First and last year an ACS 5-year range ("2019–2023") covers. */
function rangeYears(range: string | undefined): [number, number] | null {
    const m = range?.match(/^(\d{4})\D+(\d{4})$/);
    return m ? [Number(m[1]), Number(m[2])] : null;
}

/**
 * Latest published point for `geo` in or before `year` (null if none). An ACS
 * 5-year estimate also answers for any year inside its period, so 2019 shows
 * the 2019–2023 estimate, labeled with its range.
 */
export function latestPoint(
    snapshot: PublicSnapshot,
    id: SeriesId,
    geo: string,
    year: number
): SnapshotPoint | null {
    let best: SnapshotPoint | null = null;
    let covering: SnapshotPoint | null = null;
    for (const p of snapshot.series[id]?.points ?? []) {
        if (p.geo !== geo) continue;
        if (p.year <= year) {
            if (!best || p.year > best.year) best = p;
            continue;
        }
        const r = rangeYears(p.range);
        if (r && r[0] <= year && (!covering || p.year < covering.year))
            covering = p;
    }
    return best ?? covering;
}

/** The point for exactly `year` (used for the previous-year comparison). */
export function pointIn(
    snapshot: PublicSnapshot,
    id: SeriesId,
    geo: string,
    year: number
): SnapshotPoint | null {
    return (
        snapshot.series[id]?.points.find(
            (p) => p.geo === geo && p.year === year
        ) ?? null
    );
}

/** First year any of the series has a point (for the Year dropdown). */
export function firstYear(
    snapshot: PublicSnapshot,
    ids: readonly SeriesId[]
): number | null {
    let first: number | null = null;
    for (const id of ids)
        for (const p of snapshot.series[id]?.points ?? [])
            if (first === null || p.year < first) first = p.year;
    return first;
}
