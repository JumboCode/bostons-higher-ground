// Shared metric registry and data contract for /impact (agreed across the
// dashboard rebuild, #128 map, and #129 real data/years/comparisons).
//
// Client-safe: contains only static metadata, types, and pure lookup helpers.
// Server-side data resolution (sample values in the layout ticket; real
// Salesforce / public data in #129) populates `ImpactDashboardPayload` and
// passes it through `gateDashboardPayload` (sampleGate.ts) before rendering.

import type { Area, ImpactDashboardQuery, PlaceFilter } from "./query";
import type { GoodDirection } from "./change";
import {
    DETAIL_METRICS,
    METRIC_MEASUREMENTS,
    type Aggregation,
} from "./measurements";
import type { BreakdownItem } from "./networkData";
import type { ImpactDashboardPayload } from "./sampleGate";
import type { MetricSource } from "./sources";
import type { YearBasis } from "./years";

export type { ImpactDashboardPayload, MetricSource };

export const IMPACT_LAYERS = [
    "baseline",
    "reach",
    "dosage",
    "outcome",
    "longitudinal",
] as const;

export type ImpactLayer = (typeof IMPACT_LAYERS)[number];

export type LayerAccent = "pink" | "teal" | "yellow" | "ink";

export type LayerMeta = {
    id: ImpactLayer;
    label: string;
    /** Short label used in the phone bottom tab bar. */
    mobileTabLabel: string;
    question: string;
    accent: LayerAccent;
};

/** Fixed 5-layer measurement framework shared by every impact area. */
export const LAYER_META: Record<ImpactLayer, LayerMeta> = {
    baseline: {
        id: "baseline",
        label: "Community baseline",
        mobileTabLabel: "Need",
        question: "What is the disparity?",
        accent: "pink",
    },
    reach: {
        id: "reach",
        label: "Network reach",
        mobileTabLabel: "Reach",
        question: "Who is connected?",
        accent: "teal",
    },
    dosage: {
        id: "dosage",
        label: "Dosage",
        mobileTabLabel: "Dosage",
        question: "How much service?",
        accent: "pink",
    },
    outcome: {
        id: "outcome",
        label: "Outcomes",
        mobileTabLabel: "Outcomes",
        question: "Improving vs. baseline?",
        accent: "yellow",
    },
    longitudinal: {
        id: "longitudinal",
        label: "Longitudinal impact",
        mobileTabLabel: "Over time",
        question: "Sustained over time?",
        accent: "ink",
    },
};

export type MetricUnit = "%" | "count" | "index" | "days";
export type LifeStage = "early" | "k12" | "pathways";
export type MetricStatus = "defined" | "needsDefinition";
/**
 * - "kpi": one of the five layer cards.
 * - "comparison": a paired-bar row (community baseline vs. network).
 * - "detail": an extra measure listed under the panels (#129: BHG Salesforce
 *   housing metrics, other public baselines, HG survey measures).
 */
export type MetricRole = "kpi" | "comparison" | "detail";


/**
 * Static definition of one metric in the registry.
 * - `role: "kpi"` feeds one of the 5 layer KPI cards for its area.
 * - `role: "comparison"` feeds a paired-bar row in "Community baseline vs. network participants".
 */
export type ImpactMetric = {
    id: string;
    area: Area;
    layer: ImpactLayer;
    role: MetricRole;
    label: string;
    caption: string;
    unit: MetricUnit;
    /** Optional denominator for index/score metrics (e.g. 4 -> "3.95/4"). */
    scaleMax?: number;
    /** Learning & Education only: groups rows in the middle comparison chart. */
    lifeStage?: LifeStage;
    status: MetricStatus;
    /** Shown beneath "—" when a layer has no measure or data yet. */
    emptyHint?: string;
    /** Name, link, type (public / Salesforce / HG survey) and BHG cadence (#129). */
    source: MetricSource;
    /**
     * #129 year filter: "pointInTime" = that year only (rates such as
     * proficiency, attendance, share housed); "cumulative" = through the end of
     * the selected year (running totals such as families housed to date).
     */
    aggregation: Aggregation;
    /** Which direction is good for families; colors the change arrow. */
    goodDirection: GoodDirection;
    /** Overlapping ACS 5-year estimates never get a year-over-year arrow. */
    estimate?: "acs5";
};

/**
 * Explains why a metric value is null so the UI can distinguish privacy
 * suppression (MIN_GROUP_SIZE), undefined measures, and missing data.
 */
export type UnavailableReason = "suppressed" | "needsDefinition" | "noData";

/**
 * Resolved value for a single `ImpactMetric` (keyed by `metric.id`).
 * Populated from sample data in the layout ticket and swapped for real data
 * (including `change` year-over-year deltas) in #129 without touching UI components.
 */
export type MetricValue = {
    baseline?: number | null;
    network?: number | null;
    benchmark?: number | null;
    benchmarkLabel?: string;
    sample: boolean;
    asOf: string;
    /** Year-over-year or period comparison delta; populated in #129. */
    change?: number | null;
    changePeriod?: string;
    unavailableReason?: UnavailableReason;
    /** #129: "pts" for rates (percentage points), "%" for counts (percent change). */
    changeUnit?: "pts" | "%";
    /** #129: true = good for families, false = bad, null = neutral. */
    changeGood?: boolean | null;
    /** #129: what year this is, e.g. "MCAS 2025" or "Salesforce, 2026 to date". */
    asOfLabel?: string;
    /** #129: ACS 5-year period, e.g. "2019–2023". */
    range?: string;
    /** #129: what the figure covers when it is not the selected place. */
    geography?: string;
    /** #129: what the network figure covers, e.g. "BHG students on file". */
    networkLabel?: string;
};

export type DosageBucketKey = "1-5" | "6-11" | "12+";

export type DosageBucket = {
    bucket: DosageBucketKey;
    label: string;
    /** Share of participants in this dosage bucket meeting the outcome goal (%). */
    outcomePct: number | null;
    /** Share of the network in this dosage bucket (%), shown underneath the bar. */
    networkSharePct: number | null;
};

/** Data for the right-hand "More services, better outcomes" panel. */
export type DosageSeries = {
    area: Area;
    metricLabel: string;
    buckets: DosageBucket[];
    /** Low-to-high dosage difference in percentage points (e.g. 35 -> "+35 points"). */
    deltaPoints: number | null;
    sample: boolean;
    asOf: string;
};

/**
 * Hero progress card: "10,000 children and families moving from crisis to stability".
 * Intentionally cross-area (never labeled as housing-only).
 */
export type PromiseProgress = {
    currentCount: number | null;
    goal: number;
    startYear: number;
    endYear: number;
    sample: boolean;
    asOf: string;
};

/** Static metadata for one of the 6 impact areas (left rail + footer strip). */
export type AreaConfig = {
    id: Area;
    badge: string;
    name: string;
    subtitle: string;
    metricStatus: MetricStatus;
    networkActivity: string;
    measuresSummary: string;
};

/**
 * Shared map data point and slot props for #128.
 * The dashboard layout renders a placeholder with these exact props until #128 merges.
 */
export type MapNeighborhoodDatum = {
    place: string;
    baseline?: number | null;
    network?: number | null;
    /** True when 1 <= n < MIN_GROUP_SIZE (hollow ring, never a number). */
    suppressed?: boolean;
    sample: boolean;
    /** #129: year label of the need value, e.g. "ACS 2019–2023 (5-yr)". */
    needLabel?: string;
    /** #129: what the reach value counts, e.g. "Families served through 2024". */
    reachLabel?: string;
};

export type ImpactMapSlotProps = {
    area: Area;
    place: PlaceFilter;
    year: string;
    data: MapNeighborhoodDatum[];
    /** Canonical filter link builder or selection callback preserving area & year. */
    onSelectPlace?: (place: PlaceFilter) => void;
};

/**
 * Ungated server-computed dashboard payload assembled by data loaders (#129).
 * Pass this through `gateDashboardPayload` (sampleGate.ts) to produce the
 * `ImpactDashboardPayload` accepted by UI components.
 */
export type RawImpactDashboardPayload = {
    query: ImpactDashboardQuery;
    availableYears: string[];
    promise: PromiseProgress | null;
    /** Keyed by `ImpactMetric.id`. */
    values: Record<string, MetricValue>;
    dosage: DosageSeries | null;
    mapData: MapNeighborhoodDatum[];
    /** #129: current reporting year (the URL omits it). */
    defaultYear?: string;
    /** #129: calendar or fiscal year (open question for BHG). */
    yearBasis?: YearBasis;
    /** #129: category shares keyed by metric id (e.g. source of housing). */
    breakdowns?: Record<string, BreakdownItem[]>;
    /** #129: date the public data snapshot was retrieved (YYYY-MM-DD). */
    publicDataRetrieved?: string;
};

/** Six impact areas in display order (left rail on desktop, pills on phone). */
export const AREA_CONFIGS: readonly AreaConfig[] = [
    {
        id: "learning",
        badge: "LE",
        name: "Learning & Education",
        subtitle: "Early literacy to graduation",
        metricStatus: "defined",
        networkActivity:
            "NextGen Explorers after-school and Summer Learning Academy, mentoring, and coordinated Surround Care Coalition supports.",
        measuresSummary:
            "Life-stage metrics: developmental literacy, kindergarten readiness, attendance, reading and math, graduation, college enrollment.",
    },
    {
        id: "housing",
        badge: "HS",
        name: "Housing & Stability",
        subtitle: "Access, retention, ownership",
        metricStatus: "defined",
        networkActivity:
            "Families with case management or a housing referral, placement navigation, and homebuyer readiness supports.",
        measuresSummary:
            "Housing instability, evictions, homeownership rate, placement, retention, and 24-month stability.",
    },
    {
        id: "economic",
        badge: "ES",
        name: "Economic Stability",
        subtitle: "Income security and resilience",
        metricStatus: "needsDefinition",
        networkActivity:
            "Families in income supports, including the guaranteed income pilot and ongoing monthly support.",
        measuresSummary:
            "Households under $25K, savings cushion, monthly basics covered without borrowing; outcome measures need definition.",
    },
    {
        id: "health",
        badge: "HW",
        name: "Health & Wellness",
        subtitle: "Access, activity, wellbeing",
        metricStatus: "needsDefinition",
        networkActivity:
            "Families with a free Roxbury Y membership and regular monthly wellness visits per family.",
        measuresSummary:
            "Life-expectancy gap, chronic disease, access to care, activity levels and self-reported wellbeing; outcome measures need definition.",
    },
    {
        id: "workforce",
        badge: "WM",
        name: "Workforce & Mobility",
        subtitle: "Training, jobs, earnings",
        metricStatus: "needsDefinition",
        networkActivity:
            "Adults and young adults in training, 30+ paid mentors, training hours, and coaching sessions.",
        measuresSummary:
            "Unemployment, adults outside the labor force, job placement, employment rate, wages; outcome measures need definition.",
    },
    {
        id: "belonging",
        badge: "BL",
        name: "Belonging & Leadership",
        subtitle: "Parents, partners, civic voice",
        metricStatus: "defined",
        networkActivity:
            "Parents engaged (50+ at the Showcase), 14 Coalition partners, and family events and leadership roles.",
        measuresSummary:
            "Parent engagement, social connection, parent leadership, school-family relationships, and sustained civic participation.",
    },
];

/**
 * Static metric registry across all 6 areas and 5 layers.
 * #129 swaps in live values keyed by `id` without modifying UI components.
 * Additional comparison rows (e.g. Learning lifeStage rows from PDF page 3)
 * can be appended here with `role: "comparison"`.
 */
const LAYOUT_METRICS: readonly LayoutMetric[] = [
    // ---- Learning & Education ----------------------------------------------
    {
        id: "learning.baseline",
        area: "learning",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "of MA students in grades 3-8 meet ELA (2026); 41% in math",
        unit: "%",
        status: "defined",
    },
    {
        id: "learning.reach",
        area: "learning",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "children: 99 after-school and 113 summer",
        unit: "count",
        status: "defined",
    },
    {
        id: "learning.dosage",
        area: "learning",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "avg. program days per child per month",
        unit: "days",
        status: "defined",
    },
    {
        id: "learning.outcome",
        area: "learning",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "relationships with adults, SAYO after-school",
        unit: "index",
        scaleMax: 4,
        status: "defined",
    },
    {
        id: "learning.longitudinal",
        area: "learning",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "High school graduation and college enrollment, cohorts tracked 3 to 5 years",
        unit: "%",
        status: "defined",
        emptyHint: "add a 12-month follow-up measure",
    },
    {
        id: "learning.compare.early_literacy",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Developmental literacy",
        caption: "Boston 74% (MAP fluency, 2024-25)",
        unit: "%",
        lifeStage: "early",
        status: "defined",
    },
    {
        id: "learning.compare.early_readiness",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Kindergarten readiness",
        caption: "Boston 74% reported, same MAP measure",
        unit: "%",
        lifeStage: "early",
        status: "defined",
    },
    {
        id: "learning.compare.k12_attendance",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Attendance",
        caption: "MA: 17.1% chronically absent, Jun 2026",
        unit: "%",
        lifeStage: "k12",
        status: "defined",
    },
    {
        id: "learning.compare.k12_reading",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Reading proficiency",
        caption: "MA 2026; benchmark MA 2019 (52%)",
        unit: "%",
        lifeStage: "k12",
        status: "defined",
    },
    {
        id: "learning.compare.k12_math",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Math proficiency",
        caption: "MA 2026; benchmark MA 2019 (49%)",
        unit: "%",
        lifeStage: "k12",
        status: "defined",
    },
    {
        id: "learning.compare.pathways_grad",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "High school graduation",
        caption: "Add Boston Public Schools rate",
        unit: "%",
        lifeStage: "pathways",
        status: "defined",
    },
    {
        id: "learning.compare.pathways_college",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "College enrollment",
        caption: "Boston 57% (Class of 2024, year 1)",
        unit: "%",
        lifeStage: "pathways",
        status: "defined",
    },

    // ---- Housing & Stability -----------------------------------------------
    {
        id: "housing.baseline",
        area: "housing",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "homeownership rate in focus area (housing instability & evictions)",
        unit: "%",
        status: "defined",
    },
    {
        id: "housing.reach",
        area: "housing",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "families with case management or a housing referral",
        unit: "count",
        status: "defined",
    },
    {
        id: "housing.dosage",
        area: "housing",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "contacts per quarter, months in program",
        unit: "count",
        status: "defined",
        emptyHint: "add service-intensity tracking",
    },
    {
        id: "housing.outcome",
        area: "housing",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "placement, retention, homebuyer readiness",
        unit: "%",
        status: "defined",
    },
    {
        id: "housing.longitudinal",
        area: "housing",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "24-month stability and movement toward homeownership",
        unit: "%",
        status: "defined",
        emptyHint: "add a 24-month follow-up measure",
    },

    // ---- Economic Stability ------------------------------------------------
    {
        id: "economic.baseline",
        area: "economic",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "households under $25K in focus area; savings cushion",
        unit: "%",
        status: "defined",
    },
    {
        id: "economic.reach",
        area: "economic",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "families in income supports, incl. guaranteed income pilot",
        unit: "count",
        status: "defined",
        emptyHint: "connect partner intake data",
    },
    {
        id: "economic.dosage",
        area: "economic",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "months of support received",
        unit: "count",
        status: "needsDefinition",
        emptyHint: "define economic dosage measure",
    },
    {
        id: "economic.outcome",
        area: "economic",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "monthly basics covered without borrowing, savings buffer",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "needs definition with BHG partners",
    },
    {
        id: "economic.longitudinal",
        area: "economic",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "income trajectory and exit from crisis",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "add a 12-month follow-up measure",
    },

    // ---- Health & Wellness -------------------------------------------------
    {
        id: "health.baseline",
        area: "health",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "life-expectancy gap, chronic disease, access to care",
        unit: "%",
        status: "defined",
        emptyHint: "connect public health baseline",
    },
    {
        id: "health.reach",
        area: "health",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "families with a free Roxbury Y membership",
        unit: "count",
        status: "defined",
        emptyHint: "connect partner referral data",
    },
    {
        id: "health.dosage",
        area: "health",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Y visits per family per month",
        unit: "count",
        status: "needsDefinition",
        emptyHint: "define health dosage measure",
    },
    {
        id: "health.outcome",
        area: "health",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "activity levels and self-reported family wellbeing",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "needs definition with BHG partners",
    },
    {
        id: "health.longitudinal",
        area: "health",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "sustained activity and managed chronic conditions",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "add a 12-month follow-up measure",
    },

    // ---- Workforce & Mobility ----------------------------------------------
    {
        id: "workforce.baseline",
        area: "workforce",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "unemployment and adults outside the labor force",
        unit: "%",
        status: "defined",
    },
    {
        id: "workforce.reach",
        area: "workforce",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "adults and young adults in training, 30+ paid mentors",
        unit: "count",
        status: "defined",
        emptyHint: "connect workforce partner data",
    },
    {
        id: "workforce.dosage",
        area: "workforce",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "training hours, coaching sessions",
        unit: "count",
        status: "needsDefinition",
        emptyHint: "define workforce dosage measure",
    },
    {
        id: "workforce.outcome",
        area: "workforce",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "job placement, employment rate, wages",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "needs definition with BHG partners",
    },
    {
        id: "workforce.longitudinal",
        area: "workforce",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "12-month retention, earnings growth, career advancement",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "add a 12-month follow-up measure",
    },

    // ---- Belonging & Leadership --------------------------------------------
    {
        id: "belonging.baseline",
        area: "belonging",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "parent engagement and social connection",
        unit: "%",
        status: "defined",
        emptyHint: "connect community survey baseline",
    },
    {
        id: "belonging.reach",
        area: "belonging",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "parents engaged (50+ at Showcase), 14 Coalition partners",
        unit: "count",
        status: "defined",
    },
    {
        id: "belonging.dosage",
        area: "belonging",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "events and leadership roles per family",
        unit: "count",
        status: "defined",
        emptyHint: "add participation tracking",
    },
    {
        id: "belonging.outcome",
        area: "belonging",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "parent leadership and school-family relationships",
        unit: "%",
        status: "defined",
        emptyHint: "connect parent leadership outcomes",
    },
    {
        id: "belonging.longitudinal",
        area: "belonging",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "civic participation and parent leaders sustained over time",
        unit: "%",
        status: "defined",
        emptyHint: "add a 12-month follow-up measure",
    },
];

type LayoutMetric = Omit<
    ImpactMetric,
    "source" | "aggregation" | "goodDirection" | "estimate"
>;

/** Attach #129's source, aggregation and direction (measurements.ts) to a metric. */
function withMeasurement(metric: LayoutMetric): ImpactMetric {
    const measurement = METRIC_MEASUREMENTS[metric.id];
    if (!measurement)
        throw new Error(`No source/aggregation recorded for metric ${metric.id}`);
    return { ...metric, ...measurement };
}

/**
 * Static metric registry across all 6 areas: the layout ticket's KPI and
 * comparison metrics plus #129's detail metrics, each with its source,
 * aggregation (point-in-time vs. cumulative) and good direction.
 */
export const IMPACT_METRICS: readonly ImpactMetric[] = [
    ...LAYOUT_METRICS,
    ...DETAIL_METRICS,
].map(withMeasurement);

export function getAreaConfig(area: Area): AreaConfig {
    const found = AREA_CONFIGS.find((a) => a.id === area);
    if (!found) throw new Error(`Unknown impact area: ${area}`);
    return found;
}

export function getMetricsForArea(area: Area): ImpactMetric[] {
    return IMPACT_METRICS.filter((m) => m.area === area);
}

export function getKpiMetricsForArea(area: Area): ImpactMetric[] {
    return IMPACT_METRICS.filter((m) => m.area === area && m.role === "kpi");
}

export function getComparisonMetricsForArea(area: Area): ImpactMetric[] {
    return IMPACT_METRICS.filter(
        (m) => m.area === area && m.role === "comparison"
    );
}

export function getDetailMetricsForArea(area: Area): ImpactMetric[] {
    return IMPACT_METRICS.filter((m) => m.area === area && m.role === "detail");
}
