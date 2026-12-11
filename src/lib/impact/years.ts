// Year filter for /impact (#129). Client-safe.
//
// The Year dropdown replaces the old TIMEFRAMES (all time / past two years /
// this fiscal year). Each metric records in the registry whether a year means
// "that year only" (point-in-time) or "through the end of that year"
// (cumulative); see `aggregation` in metrics.ts.

import type { Area } from "./query";

export type YearBasis = "calendar" | "fiscal";

/**
 * OPEN QUESTION for BHG (#129): calendar year or fiscal year?
 * Calendar year until BHG confirms. Switching to "fiscal" here changes every
 * Salesforce window (and the year labels) in one place.
 */
export const YEAR_BASIS: YearBasis = "calendar";

/** Fiscal year N runs from this month of N-1 through the month before it in N (July = FY Jul–Jun). */
export const FISCAL_YEAR_START_MONTH: number = 7;

/**
 * Earliest year offered per area (Brandy's estimates: 2018 for housing, about
 * 2020 for education). Areas fed only by public baselines start at their
 * first published year; `availableYears` also drops years with no data.
 */
export const EARLIEST_YEAR: Record<Area, number> = {
    learning: 2020,
    housing: 2018,
    economic: 2018,
    health: 2018,
    workforce: 2018,
    belonging: 2018,
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Inclusive ISO date bounds (YYYY-MM-DD) of a reporting year. */
export function yearRange(
    year: number,
    basis: YearBasis = YEAR_BASIS
): { start: string; end: string } {
    if (basis === "calendar" || FISCAL_YEAR_START_MONTH === 1)
        return { start: `${year}-01-01`, end: `${year}-12-31` };
    // FY N runs from FISCAL_YEAR_START_MONTH of N-1 to the month before it in N.
    const endMonth = FISCAL_YEAR_START_MONTH - 1;
    const lastDay = new Date(Date.UTC(year, endMonth, 0)).getUTCDate();
    return {
        start: `${year - 1}-${pad(FISCAL_YEAR_START_MONTH)}-01`,
        end: `${year}-${pad(endMonth)}-${pad(lastDay)}`,
    };
}

/** Reporting year containing an ISO date (YYYY-MM-DD). */
export function reportingYearOf(
    isoDate: string,
    basis: YearBasis = YEAR_BASIS
): number {
    const year = Number(isoDate.slice(0, 4));
    const month = Number(isoDate.slice(5, 7));
    if (basis === "calendar" || FISCAL_YEAR_START_MONTH === 1) return year;
    return month >= FISCAL_YEAR_START_MONTH ? year + 1 : year;
}

/** Dropdown label: "2026" or "FY2026". */
export function yearLabel(year: number | string, basis: YearBasis = YEAR_BASIS) {
    return basis === "fiscal" ? `FY${year}` : String(year);
}

/** Years from `first` through `last`, newest first (dropdown order). */
export function yearsBetween(first: number, last: number): string[] {
    const out: string[] = [];
    for (let y = last; y >= first; y--) out.push(String(y));
    return out;
}
