// BHG network figures for /impact by year and place (#129). Pure, server-only
// (places.ts loads the map shapes); unit-tested in tests/impact-real-data.test.ts.
//
// Counting rules follow docs/public-impact-data.md:
// - Families are distinct trimmed Family IDs (canonicalFamilies), placed by
//   their current city/ZIP.
// - "Housed" means a valid dateHoused, the same definition as
//   getPublicImpactData(): only a dated housing can be placed in a year.
//   (Open question for BHG: status "housed" without a date is not counted.)
// - Counts under MIN_GROUP_SIZE (including 0) are suppressed (null +
//   suppressed: true); every other count is rounded to the nearest
//   PUBLIC_ROUNDING. Exact counts never leave the server, so a hidden group
//   can't be recovered by subtracting published figures (place vs. total,
//   town vs. statewide, year vs. year).
// - Shares must clear publishablePct on exact counts (both sides >=
//   MIN_GROUP_SIZE), but the published percent is computed from the rounded
//   counts, so it reveals nothing the rounded counts don't.
// - Point-in-time figures use only the selected year; cumulative figures run
//   through the end of the selected year (never past today).

import {
    MIN_GROUP_SIZE,
    type AttendanceRecord,
    type StudentRecord,
} from "@/lib/chart-definitions";
import { canonicalFamilies } from "@/lib/family-metrics";

import { currentStudents, publishablePct } from "./aggregate";
import { placeOf } from "./places";
import { FOCUS_NEIGHBORHOODS, type PlaceFilter } from "./query";
import { yearRange, type YearBasis, YEAR_BASIS } from "./years";

export type NetworkHousingRow = {
    familyId?: string | null;
    intakeDate: string | null;
    dateHoused: string | null;
    currentStatus?: string | null;
    sourceOfHousing?: string | null;
    city?: string | null;
    zipCode?: string | null;
    school?: string | null;
    studentCount?: number | null;
};

/** Published BHG counts are rounded to a multiple of this. */
export const PUBLIC_ROUNDING = 5;

/** Round an exact count for publication (12 -> 10, 13 -> 15). */
export const publicRound = (n: number): number =>
    Math.round(n / PUBLIC_ROUNDING) * PUBLIC_ROUNDING;

/**
 * A published count: null with `suppressed` under MIN_GROUP_SIZE (0 too, so a
 * hidden cell is never known to be at least 1), otherwise rounded. `n` is the
 * exact count for server-side rules only; it is never put in the payload.
 */
export type SafeCount = { value: number | null; suppressed: boolean; n: number };

export const safeCount = (n: number): SafeCount =>
    n < MIN_GROUP_SIZE
        ? { value: null, suppressed: true, n }
        : { value: publicRound(n), suppressed: false, n };

/** Whole percent of rounded counts, or null when either side is too small. */
function publicPct(part: number, whole: number): number | null {
    return publishablePct(part, whole) === null
        ? null
        : Math.round((publicRound(part) / publicRound(whole)) * 100);
}

export type SafeShare = {
    value: number | null;
    suppressed: boolean;
    /** Denominator (group size) for the change-arrow privacy rule. */
    n: number;
};

// An empty group is hidden like a small one: "no data" for 0 but "hidden"
// for 1-9 would reveal whether anyone is in the group.
const safeShare = (part: number, whole: number): SafeShare => {
    const value = publicPct(part, whole);
    return { value, suppressed: value === null, n: whole };
};

export type BreakdownItem = { label: string; pct: number };

export type HousingYearStats = {
    year: number;
    /** Families served (intake, or housing if no intake) through year end. Cumulative. */
    familiesServed: SafeCount;
    /** Families with a housing date through year end. Cumulative. */
    familiesHousedToDate: SafeCount;
    /** Families first housed during the year. Point-in-time. */
    familiesHousedInYear: SafeCount;
    /** Of families who joined during the year, share housed by year end. Point-in-time. */
    shareHoused: SafeShare;
    /**
     * Children in families housed through year end. Withheld: published next
     * to the rounded family count, a second rounded count of the same families
     * can narrow a hidden small group (tests/impact-disclosure.test.ts).
     * Salesforce student_count is empty today; revisit with BHG once it isn't.
     */
    studentsHoused: SafeCount;
    /** Distinct schools of families served through year end. Cumulative. */
    schoolsServed: SafeCount;
    /**
     * Shares by housing source among families housed in any year through
     * today, so it doesn't change with the year filter: a per-year breakdown
     * next to rounded yearly totals let a hidden yearly step be solved for
     * (tests/impact-disclosure.test.ts). Statewide only: breakdowns for
     * several places that add up to one another pin hidden cells (a source
     * with 1 family in Mattapan). Empty unless the all-time count is published.
     */
    housingSources: BreakdownItem[];
};

function inPlace(neighborhood: string | null, place: PlaceFilter) {
    if (place === "Massachusetts") return true; // statewide: every BHG family
    if (place === "all")
        return (FOCUS_NEIGHBORHOODS as readonly string[]).includes(
            neighborhood ?? ""
        );
    return neighborhood === place;
}

const minDate = (a: string, b: string) => (a < b ? a : b);

/** Families in the selected place, one row each (earliest intake / housing). */
export function familiesIn<T extends NetworkHousingRow>(
    rows: readonly T[],
    place: PlaceFilter
) {
    const families = canonicalFamilies(
        rows.map((r) => ({
            ...r,
            familyId: r.familyId ?? undefined,
        }))
    );
    return families.filter((f) =>
        inPlace(placeOf(f.city ?? null, f.zipCode ?? null).neighborhood, place)
    );
}

/** Housing figures for one place and year. `today` caps every window. */
export function housingYearStats(
    rows: readonly NetworkHousingRow[],
    place: PlaceFilter,
    year: number,
    today: string,
    basis: YearBasis = YEAR_BASIS
): HousingYearStats {
    const range = yearRange(year, basis);
    const end = minDate(range.end, today);
    const start = range.start;
    const families = familiesIn(rows, place);

    const valid = (d: string | null | undefined) =>
        d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : null;
    const housedOn = (f: (typeof families)[number]) => valid(f.dateHoused);
    const joinedOn = (f: (typeof families)[number]) =>
        valid(f.intakeDate) ?? housedOn(f);

    const served = families.filter((f) => {
        const d = joinedOn(f);
        return d !== null && d <= end;
    });
    const housedToDate = families.filter((f) => {
        const d = housedOn(f);
        return d !== null && d <= end;
    });
    const housedInYear = housedToDate.filter((f) => housedOn(f)! >= start);
    const housedEver = families.filter((f) => housedOn(f) !== null);
    const joinedInYear = families.filter((f) => {
        const d = valid(f.intakeDate);
        return d !== null && d >= start && d <= end;
    });
    const joinedAndHoused = joinedInYear.filter((f) => {
        const d = housedOn(f);
        return d !== null && d <= end;
    });

    // The school field is empty in some syncs (Salesforce field mapping):
    // report "no data", never a misleading 0.
    const hasSchools = rows.some((r) => Boolean(r.school?.trim()));
    const schools = new Set(
        served.flatMap((f) => (f.school?.trim() ? [f.school.trim()] : []))
    );

    const stats: HousingYearStats = {
        year,
        familiesServed: safeCount(served.length),
        familiesHousedToDate: safeCount(housedToDate.length),
        familiesHousedInYear: safeCount(housedInYear.length),
        shareHoused: safeShare(joinedAndHoused.length, joinedInYear.length),
        studentsHoused: { value: null, suppressed: false, n: housedToDate.length },
        schoolsServed: !hasSchools
            ? { value: null, suppressed: false, n: served.length }
            : served.length < MIN_GROUP_SIZE && served.length > 0
              ? { value: null, suppressed: true, n: served.length }
              : { ...safeCount(schools.size), n: served.length },
        housingSources:
            place !== "Massachusetts" || safeCount(housedEver.length).suppressed
                ? []
                : sourceBreakdown(
                      housedEver.map(
                          (f) => f.housedSource ?? f.sourceOfHousing ?? null
                      )
                  ),
    };
    if (place !== "all") return stats;

    const hoods = FOCUS_NEIGHBORHOODS.map((h) =>
        housingYearStats(rows, h, year, today, basis)
    );
    for (const key of [
        "familiesServed",
        "familiesHousedToDate",
        "familiesHousedInYear",
        "schoolsServed",
    ] as const)
        stats[key] = hideIfAnyHidden(stats[key], hoods.map((h) => h[key]));
    return stats;
}

/**
 * Statewide map: only towns with a published count are listed. Listing hidden
 * towns too would tell the public each has at least one family, and with the
 * rounded statewide total that can pin a hidden town exactly.
 */
function publishedTowns(counts: Map<string, number>): Record<string, SafeCount> {
    return Object.fromEntries(
        [...counts]
            .map(([town, n]) => [town, safeCount(n)] as const)
            .filter(([, c]) => !c.suppressed)
    );
}

/**
 * "all" is the sum of the focus neighborhoods, which the map shows one by
 * one: when any of them is hidden, hide the total too, or subtracting the
 * visible ones from it could recover the hidden one.
 */
function hideIfAnyHidden(total: SafeCount, parts: SafeCount[]): SafeCount {
    return !total.suppressed && parts.some((p) => p.suppressed)
        ? { value: null, suppressed: true, n: total.n }
        : total;
}

export const OTHER_SOURCES = "Smaller groups combined";

/**
 * Shares by category, each published only when it and everyone else clear
 * MIN_GROUP_SIZE. Small categories are pooled into OTHER_SOURCES; when that
 * pool is itself too small, the smallest shown category is folded in until it
 * clears, so the hidden remainder can't be inferred from 100% minus the rest.
 */
export function sourceBreakdown(values: (string | null)[]): BreakdownItem[] {
    const total = values.length;
    if (total < MIN_GROUP_SIZE) return [];
    const counts = new Map<string, number>();
    for (const v of values) {
        const key = v?.trim() || "Not recorded";
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const shown = [...counts.entries()]
        .filter(([, n]) => publishablePct(n, total) !== null)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    let other = total - shown.reduce((s, [, n]) => s + n, 0);
    while (other > 0 && other < MIN_GROUP_SIZE && shown.length > 0) {
        other += shown.pop()![1];
    }
    if (other > 0 && publishablePct(other, total) === null) return [];
    const parts: [string, number][] = [
        ...shown,
        ...(other > 0 ? [[OTHER_SOURCES, other] as [string, number]] : []),
    ];
    // Percent of the rounded parts' sum: uses only rounded counts (like the
    // rest of the page) and adds up to about 100%, which percent-of-rounded-
    // total didn't (four sources of 13 of 52 showed as 30% each).
    const rounded = parts.map(([label, n]) => [label, publicRound(n)] as const);
    const sum = rounded.reduce((s, [, n]) => s + n, 0);
    return rounded.map(([label, n]) => ({
        label,
        pct: Math.round((n / sum) * 100),
    }));
}

/** Housing reach per focus neighborhood, cumulative through `year` (map Reach). */
export function housingReachByNeighborhood(
    rows: readonly NetworkHousingRow[],
    year: number,
    today: string,
    basis: YearBasis = YEAR_BASIS
): Record<(typeof FOCUS_NEIGHBORHOODS)[number], SafeCount> {
    const out = {} as Record<(typeof FOCUS_NEIGHBORHOODS)[number], SafeCount>;
    for (const hood of FOCUS_NEIGHBORHOODS)
        out[hood] = housingYearStats(rows, hood, year, today, basis).familiesServed;
    return out;
}

/** Housing reach per Massachusetts town (statewide map), cumulative through `year`. */
export function housingReachByTown(
    rows: readonly NetworkHousingRow[],
    year: number,
    today: string,
    basis: YearBasis = YEAR_BASIS
): Record<string, SafeCount> {
    const end = minDate(yearRange(year, basis).end, today);
    const valid = (d: string | null | undefined) =>
        d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today ? d : null;
    const counts = new Map<string, number>();
    for (const f of familiesIn(rows, "Massachusetts")) {
        const joined = valid(f.intakeDate) ?? valid(f.dateHoused);
        const town = placeOf(f.city ?? null, f.zipCode ?? null).town;
        if (!town || !joined || joined > end) continue;
        counts.set(town, (counts.get(town) ?? 0) + 1);
    }
    return publishedTowns(counts);
}

export type EducationRowsInput = {
    students: StudentRecord[];
    attendance: AttendanceRecord[];
};

export type ParticipantStats = {
    /** Distinct BHG students on file (education rows carry no dates). */
    students: SafeCount;
    /** Share of BHG students with average daily attendance >= 90%. */
    attending90: SafeShare;
};

/** BHG participants from the existing education tables, for a place. */
export function participantStats(
    education: EducationRowsInput,
    place: PlaceFilter
): ParticipantStats {
    const students = currentStudents(education.students).filter((s) =>
        inPlace(placeOf(s.city, s.zip).neighborhood, place)
    );
    const ids = new Set(students.map((s) => s.studentId));
    const adaByStudent = new Map<number, number[]>();
    for (const a of education.attendance) {
        const ada = Number(a.ada);
        if (!ids.has(a.studentId) || !Number.isFinite(ada)) continue;
        adaByStudent.set(a.studentId, [
            ...(adaByStudent.get(a.studentId) ?? []),
            ada,
        ]);
    }
    const averages = [...adaByStudent.values()].map(
        (v) => v.reduce((s, n) => s + n, 0) / v.length
    );
    const regular = averages.filter((ada) => ada >= 0.9).length;
    const total = safeCount(students.length);
    return {
        // The map shows each focus neighborhood's students; see hideIfAnyHidden.
        students:
            place === "all"
                ? hideIfAnyHidden(
                      total,
                      FOCUS_NEIGHBORHOODS.map(
                          (h) => participantStats(education, h).students
                      )
                  )
                : total,
        attending90: safeShare(regular, averages.length),
    };
}

/** BHG students per Massachusetts town (statewide map). */
export function participantsByTown(
    education: EducationRowsInput
): Record<string, SafeCount> {
    const counts = new Map<string, number>();
    for (const s of currentStudents(education.students)) {
        const town = placeOf(s.city, s.zip).town;
        if (town) counts.set(town, (counts.get(town) ?? 0) + 1);
    }
    return publishedTowns(counts);
}
