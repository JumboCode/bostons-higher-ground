// Real /impact dashboard data (#129). Pure and server-only; page.tsx loads the
// rows and passes the result through gateDashboardPayload (sampleGate.ts).
//
// - Public baselines come from the checked-in snapshot (publicBaselines.ts),
//   each value labeled with its own source year ("MCAS 2025").
// - Reach and BHG metrics come from Salesforce-synced housing records and the
//   education tables (networkData.ts), with MIN_GROUP_SIZE suppression.
// - Values that are still sample (Village Promise count, learning dosage,
//   SAYO, belonging reach) stay `sample: true`, so production drops them.
// - Every value carries `asOf` and a change vs the previous year when the
//   change rules in change.ts allow it.

import { computeChange, type YearPoint } from "./change";
import {
    IMPACT_METRICS,
    type ImpactMetric,
    type MapNeighborhoodDatum,
    type MetricValue,
    type RawImpactDashboardPayload,
} from "./metrics";
import {
    housingReachByNeighborhood,
    housingReachByTown,
    participantsByTown,
    housingYearStats,
    participantStats,
    type BreakdownItem,
    type EducationRowsInput,
    type HousingYearStats,
    type NetworkHousingRow,
    type SafeCount,
    type SafeShare,
} from "./networkData";
import {
    firstYear,
    latestPoint,
    pointIn,
    type PublicSnapshot,
    type SeriesId,
    type SnapshotPoint,
} from "./publicBaselines";
import {
    FOCUS_NEIGHBORHOODS,
    parseImpactQuery,
    type Area,
    type ImpactDashboardQuery,
    type PlaceFilter,
    type RawImpactSearchParams,
} from "./query";
import { buildSampleDashboardPayload } from "./sampleData";
import {
    EARLIEST_YEAR,
    reportingYearOf,
    yearsBetween,
    YEAR_BASIS,
    type YearBasis,
} from "./years";

export type ImpactDataInputs = {
    /** Salesforce-synced housing rows; null when the database is unavailable. */
    housing: readonly NetworkHousingRow[] | null;
    /** Education tables; null when unavailable. */
    education: EducationRowsInput | null;
    snapshot: PublicSnapshot;
    /** Boston calendar day, YYYY-MM-DD. */
    today: string;
    basis?: YearBasis;
};

const METRIC_BY_ID = new Map(IMPACT_METRICS.map((m) => [m.id, m]));
const metric = (id: string): ImpactMetric => {
    const m = METRIC_BY_ID.get(id);
    if (!m) throw new Error(`Unknown impact metric: ${id}`);
    return m;
};

/** Public series behind each area (for the Year dropdown). */
const AREA_SERIES: Record<Area, SeriesId[]> = {
    learning: [
        "dese.mcasEla38",
        "dese.mcasMath38",
        "dese.chronicAbsence",
        "dese.graduation4yr",
        "dese.collegeByMarch",
    ],
    housing: ["acs.homeownership", "dese.homelessStudents"],
    economic: ["acs.householdsUnder25k", "acs.poverty"],
    health: ["acs.uninsured"],
    workforce: ["der.unemployment", "acs.bachelorsPlus"],
    belonging: [],
};

/** DESE / LAUS publish Boston (district / city) and statewide figures only. */
const cityGeo = (place: PlaceFilter) =>
    place === "Massachusetts" ? "Massachusetts" : "Boston";
const cityGeoLabel = (place: PlaceFilter) =>
    place === "Massachusetts" ? "Massachusetts" : "Boston Public Schools (district)";
/** ACS neighborhood estimates: the three focus neighborhoods and their total. */
const acsGeo = (place: PlaceFilter) =>
    place === "Massachusetts" ? null : place;
const acsGeoLabel = (place: PlaceFilter) =>
    place === "all" ? "Roxbury, Dorchester & Mattapan" : place;

function firstSalesforceYear(
    rows: readonly NetworkHousingRow[],
    basis: YearBasis
): number | null {
    let first: string | null = null;
    for (const r of rows)
        for (const d of [r.intakeDate, r.dateHoused])
            if (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && (!first || d < first))
                first = d;
    return first ? reportingYearOf(first, basis) : null;
}

/** Years offered in the dropdown for an area: no years without data. */
export function availableYearsFor(area: Area, inputs: ImpactDataInputs): string[] {
    const basis = inputs.basis ?? YEAR_BASIS;
    const current = reportingYearOf(inputs.today, basis);
    const firsts: number[] = [];
    const pub = firstYear(inputs.snapshot, AREA_SERIES[area]);
    if (pub !== null) firsts.push(pub);
    if (area === "housing" && inputs.housing?.length) {
        const sf = firstSalesforceYear(inputs.housing, basis);
        if (sf !== null) firsts.push(sf);
    }
    if (area === "learning" && inputs.education?.students.length)
        firsts.push(current); // undated rows: shown for every offered year
    if (firsts.length === 0) return [String(current)];
    const first = Math.max(EARLIEST_YEAR[area], Math.min(...firsts));
    return yearsBetween(Math.min(first, current), current);
}

// ---- value builders --------------------------------------------------------

function changeFields(
    m: ImpactMetric,
    current: YearPoint | null,
    previous: YearPoint | null,
    changePeriod: string
): Pick<MetricValue, "change" | "changeUnit" | "changeGood" | "changePeriod"> {
    const c = computeChange(m, current, previous);
    if (!c) return {};
    return { ...c, changePeriod };
}

/** Same calendar date one year earlier (Feb 29 -> Feb 28). */
function yearEarlier(isoDate: string): string {
    const y = Number(isoDate.slice(0, 4)) - 1;
    const md = isoDate.slice(5) === "02-29" ? "02-28" : isoDate.slice(5);
    return `${y}-${md}`;
}

/** A public baseline value; `side` picks the baseline or network field. */
function publicValue(
    m: ImpactMetric,
    snapshot: PublicSnapshot,
    id: SeriesId,
    geo: string | null,
    geography: string,
    year: number,
    transform: (v: number) => number = (v) => v
): MetricValue {
    const point = geo ? latestPoint(snapshot, id, geo, year) : null;
    if (!point)
        return {
            baseline: null,
            sample: false,
            asOf: String(year),
            unavailableReason: "noData",
            geography,
        };
    const prev = m.estimate
        ? null
        : pointIn(snapshot, id, point.geo, point.year - 1);
    const asPoint = (p: SnapshotPoint | null): YearPoint | null =>
        p && { value: transform(p.value), n: p.n, publicAggregate: true };
    return {
        baseline: transform(point.value),
        sample: false,
        asOf: String(point.year),
        asOfLabel: point.label,
        range: point.range,
        geography,
        ...changeFields(m, asPoint(point), asPoint(prev), `vs ${point.year - 1}`),
    };
}

const toPoint = (s: SafeCount | SafeShare): YearPoint => ({
    value: s.value,
    n: s.n,
    suppressed: s.suppressed,
});

function networkValue(
    m: ImpactMetric,
    current: SafeCount | SafeShare,
    previous: SafeCount | SafeShare | null,
    year: number,
    asOfLabel: string,
    changePeriod = `vs ${year - 1}`
): MetricValue {
    return {
        network: current.value,
        sample: false,
        asOf: String(year),
        asOfLabel,
        unavailableReason: current.suppressed
            ? "suppressed"
            : current.value === null
              ? "noData"
              : undefined,
        ...changeFields(
            m,
            toPoint(current),
            previous ? toPoint(previous) : null,
            changePeriod
        ),
    };
}

const unavailable = (m: ImpactMetric, year: number): MetricValue => ({
    sample: false,
    asOf: String(year),
    unavailableReason: m.status === "needsDefinition" ? "needsDefinition" : "noData",
});

function salesforceLabel(year: number, today: string, basis: YearBasis) {
    const current = reportingYearOf(today, basis);
    const y = basis === "fiscal" ? `FY${year}` : String(year);
    return year === current ? `Salesforce, ${y} to date` : `Salesforce, ${y}`;
}

// ---- areas -----------------------------------------------------------------

function learningValues(
    q: ImpactDashboardQuery,
    year: number,
    inputs: ImpactDataInputs
): Record<string, MetricValue> {
    const s = inputs.snapshot;
    const geo = cityGeo(q.place);
    const where = cityGeoLabel(q.place);
    const values: Record<string, MetricValue> = {};
    const notChronic = (v: number) => Math.round((100 - v) * 10) / 10;

    values["learning.baseline"] = publicValue(
        metric("learning.baseline"), s, "dese.mcasEla38", geo, where, year
    );

    const participants = inputs.education
        ? participantStats(inputs.education, q.place)
        : null;
    values["learning.reach"] = participants
        ? // Education rows carry no dates: the same roster for every year,
          // so there is no previous year to compare with.
          networkValue(
              metric("learning.reach"),
              participants.students,
              null,
              year,
              "All students on file (undated)"
          )
        : unavailable(metric("learning.reach"), year);

    const reading = publicValue(
        metric("learning.compare.k12_reading"), s, "dese.mcasEla38", geo, where, year
    );
    const math = publicValue(
        metric("learning.compare.k12_math"), s, "dese.mcasMath38", geo, where, year
    );
    if (geo !== "Massachusetts") {
        const ela19 = pointIn(s, "dese.mcasEla38", "Massachusetts", 2019);
        const math19 = pointIn(s, "dese.mcasMath38", "Massachusetts", 2019);
        if (ela19) {
            reading.benchmark = ela19.value;
            reading.benchmarkLabel = `MA 2019, pre-pandemic (${Math.round(ela19.value)}%)`;
        }
        if (math19) {
            math.benchmark = math19.value;
            math.benchmarkLabel = `MA 2019, pre-pandemic (${Math.round(math19.value)}%)`;
        }
    }
    values["learning.compare.k12_reading"] = reading;
    values["learning.compare.k12_math"] = math;

    const attendance = publicValue(
        metric("learning.compare.k12_attendance"),
        s,
        "dese.chronicAbsence",
        geo,
        where,
        year,
        notChronic
    );
    if (participants) {
        attendance.network = participants.attending90.value;
        attendance.networkLabel = "BHG students on file (undated)";
    }
    values["learning.compare.k12_attendance"] = attendance;
    values["learning.detail.chronic_absence"] = publicValue(
        metric("learning.detail.chronic_absence"),
        s,
        "dese.chronicAbsence",
        geo,
        where,
        year
    );

    for (const [id, series] of [
        ["learning.compare.pathways_grad", "dese.graduation4yr"],
        ["learning.compare.pathways_college", "dese.collegeByMarch"],
    ] as const) {
        const v = publicValue(metric(id), s, series, geo, where, year);
        if (geo !== "Massachusetts" && v.baseline != null) {
            const ma = pointIn(s, series, "Massachusetts", Number(v.asOf));
            if (ma) {
                v.benchmark = ma.value;
                v.benchmarkLabel = `MA ${ma.year} (${Math.round(ma.value)}%)`;
            }
        }
        values[id] = v;
    }

    for (const id of [
        "learning.compare.early_literacy",
        "learning.compare.early_readiness",
        "learning.longitudinal",
    ])
        values[id] = unavailable(metric(id), year);
    return values;
}

function housingValues(
    q: ImpactDashboardQuery,
    year: number,
    inputs: ImpactDataInputs,
    breakdowns: Record<string, BreakdownItem[]>
): Record<string, MetricValue> {
    const basis = inputs.basis ?? YEAR_BASIS;
    const s = inputs.snapshot;
    const values: Record<string, MetricValue> = {};

    values["housing.baseline"] = publicValue(
        metric("housing.baseline"),
        s,
        "acs.homeownership",
        acsGeo(q.place),
        acsGeoLabel(q.place),
        year
    );
    values["housing.detail.homeless_students"] = publicValue(
        metric("housing.detail.homeless_students"),
        s,
        "dese.homelessStudents",
        "Massachusetts",
        "Massachusetts (statewide)",
        year
    );
    // Counts sit in `network` for detail rows; public counts are baselines.
    const hs = values["housing.detail.homeless_students"];
    hs.network = hs.baseline;
    values["housing.detail.evictions"] = unavailable(
        metric("housing.detail.evictions"),
        year
    );

    if (!inputs.housing) {
        for (const id of [
            "housing.reach",
            "housing.outcome",
            "housing.detail.families_housed_to_date",
            "housing.detail.families_housed_year",
            "housing.detail.students_housed",
            "housing.detail.schools_served",
        ])
            values[id] = unavailable(metric(id), year);
    } else {
        const cur = housingYearStats(inputs.housing, q.place, year, inputs.today, basis);
        // The current year is still in progress: compare year-to-date with the
        // same date a year earlier, not with the whole previous year.
        const inProgress = year === reportingYearOf(inputs.today, basis);
        const prev: HousingYearStats = housingYearStats(
            inputs.housing,
            q.place,
            year - 1,
            inProgress ? yearEarlier(inputs.today) : inputs.today,
            basis
        );
        const changePeriod = inProgress
            ? `vs same date ${year - 1}`
            : `vs ${year - 1}`;
        const label = salesforceLabel(year, inputs.today, basis);
        const pairs: [string, keyof HousingYearStats][] = [
            ["housing.reach", "familiesServed"],
            ["housing.outcome", "shareHoused"],
            ["housing.detail.families_housed_to_date", "familiesHousedToDate"],
            ["housing.detail.families_housed_year", "familiesHousedInYear"],
            ["housing.detail.students_housed", "studentsHoused"],
            ["housing.detail.schools_served", "schoolsServed"],
        ];
        for (const [id, key] of pairs)
            values[id] = networkValue(
                metric(id),
                cur[key] as SafeCount,
                prev[key] as SafeCount,
                year,
                label,
                changePeriod
            );
        // All years through today, whatever year is selected (see networkData).
        const sourcesAsOf = inputs.today.slice(0, 4);
        const sourcesLabel = "Salesforce, all years to date";
        if (cur.housingSources.length) {
            breakdowns["housing.detail.housing_sources"] = cur.housingSources;
            values["housing.detail.housing_sources"] = {
                sample: false,
                asOf: sourcesAsOf,
                asOfLabel: sourcesLabel,
            };
        } else {
            values["housing.detail.housing_sources"] = {
                sample: false,
                asOf: sourcesAsOf,
                asOfLabel: sourcesLabel,
                unavailableReason: inputs.housing.length ? "suppressed" : "noData",
            };
        }
    }

    for (const id of ["housing.dosage", "housing.longitudinal"])
        values[id] = unavailable(metric(id), year);
    return values;
}

function otherAreaValues(
    area: Exclude<Area, "learning" | "housing">,
    q: ImpactDashboardQuery,
    year: number,
    inputs: ImpactDataInputs
): Record<string, MetricValue> {
    const s = inputs.snapshot;
    const acs = (id: string, series: SeriesId) =>
        publicValue(metric(id), s, series, acsGeo(q.place), acsGeoLabel(q.place), year);
    const values: Record<string, MetricValue> = {};
    if (area === "economic") {
        values["economic.baseline"] = acs("economic.baseline", "acs.householdsUnder25k");
        values["economic.detail.poverty"] = acs("economic.detail.poverty", "acs.poverty");
    }
    if (area === "health")
        values["health.baseline"] = acs("health.baseline", "acs.uninsured");
    if (area === "workforce") {
        values["workforce.baseline"] = publicValue(
            metric("workforce.baseline"),
            s,
            "der.unemployment",
            q.place === "Massachusetts" ? null : "Boston",
            "Boston (citywide)",
            year
        );
        values["workforce.detail.bachelors_plus"] = acs(
            "workforce.detail.bachelors_plus",
            "acs.bachelorsPlus"
        );
    }
    for (const m of IMPACT_METRICS)
        if (m.area === area && !values[m.id]) values[m.id] = unavailable(m, year);
    return values;
}

// ---- map -------------------------------------------------------------------

/** Need metric drawn on the map per area (null: no neighborhood-level source). */
const MAP_NEED: Partial<Record<Area, { series: SeriesId; invert?: boolean }>> = {
    housing: { series: "acs.homeownership", invert: true }, // share not owner-occupied
    economic: { series: "acs.householdsUnder25k" },
    health: { series: "acs.uninsured" },
};

/** Statewide map: BHG reach by town (no town-level need source yet). */
function buildStateMapData(
    q: ImpactDashboardQuery,
    year: number,
    inputs: ImpactDataInputs
): MapNeighborhoodDatum[] {
    const basis = inputs.basis ?? YEAR_BASIS;
    const byTown =
        q.area === "housing" && inputs.housing
            ? housingReachByTown(inputs.housing, year, inputs.today, basis)
            : q.area === "learning" && inputs.education
              ? participantsByTown(inputs.education)
              : {};
    const reachLabel =
        q.area === "housing"
            ? `Families served through ${year} (cumulative)`
            : q.area === "learning"
              ? "BHG students on file"
              : undefined;
    return Object.entries(byTown).map(([town, r]) => ({
        place: town,
        baseline: null,
        network: r.value,
        suppressed: r.suppressed,
        sample: false,
        reachLabel,
    }));
}

function buildMapData(
    q: ImpactDashboardQuery,
    year: number,
    inputs: ImpactDataInputs
): MapNeighborhoodDatum[] {
    const basis = inputs.basis ?? YEAR_BASIS;
    if (q.place === "Massachusetts") return buildStateMapData(q, year, inputs);
    const need = MAP_NEED[q.area];
    const reach =
        q.area === "housing" && inputs.housing
            ? housingReachByNeighborhood(inputs.housing, year, inputs.today, basis)
            : null;
    const studentReach =
        q.area === "learning" && inputs.education
            ? Object.fromEntries(
                  FOCUS_NEIGHBORHOODS.map((h) => [
                      h,
                      participantStats(inputs.education!, h).students,
                  ])
              )
            : null;
    return FOCUS_NEIGHBORHOODS.map((hood) => {
        const point = need
            ? latestPoint(inputs.snapshot, need.series, hood, year)
            : null;
        const baseline = point
            ? need?.invert
                ? Math.round((100 - point.value) * 10) / 10
                : point.value
            : null;
        const r: SafeCount | null = reach?.[hood] ?? studentReach?.[hood] ?? null;
        return {
            place: hood,
            baseline,
            network: r?.value ?? null,
            suppressed: r?.suppressed ?? false,
            sample: false,
            needLabel: point?.label,
            reachLabel: reach
                ? `Families served through ${year} (cumulative)`
                : studentReach
                  ? "BHG students on file"
                  : undefined,
        };
    });
}

// ---- payload ---------------------------------------------------------------

export function buildImpactDashboardPayload(
    rawQuery: RawImpactSearchParams,
    inputs: ImpactDataInputs
): RawImpactDashboardPayload {
    const basis = inputs.basis ?? YEAR_BASIS;
    const defaultYear = String(reportingYearOf(inputs.today, basis));
    const area = parseImpactQuery(rawQuery, { availableYears: [], defaultYear }).area;
    const availableYears = availableYearsFor(area, inputs);
    const query = parseImpactQuery(rawQuery, { availableYears, defaultYear });
    const year = Number(query.year);

    const breakdowns: Record<string, BreakdownItem[]> = {};
    const values =
        query.area === "learning"
            ? learningValues(query, year, inputs)
            : query.area === "housing"
              ? housingValues(query, year, inputs, breakdowns)
              : otherAreaValues(query.area, query, year, inputs);

    // Still-sample pieces (gated out in production): Village Promise count
    // (BHG hasn't defined it), learning dosage (no check-in data yet), SAYO
    // and belonging reach (PDF figures pending confirmation).
    const sample = buildSampleDashboardPayload(query);
    for (const id of ["learning.dosage", "learning.outcome", "belonging.reach"])
        if (sample.values[id]) values[id] = sample.values[id];

    return {
        query,
        availableYears,
        defaultYear,
        yearBasis: basis,
        promise: sample.promise,
        values,
        dosage: sample.dosage,
        mapData: buildMapData(query, year, inputs),
        breakdowns,
        publicDataRetrieved: inputs.snapshot.retrieved,
    };
}
