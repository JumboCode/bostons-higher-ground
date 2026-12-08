// Shared metric registry and data contract for /impact (agreed across the
// dashboard rebuild, #128 map, and #129 real data/years/comparisons).
//
// Client-safe: contains only static metadata, types, and pure lookup helpers.
// Server-side data resolution (sample values in the layout ticket; real
// Salesforce / public data in #129) populates `ImpactDashboardPayload` and
// passes it through `gateDashboardPayload` (sampleGate.ts) before rendering.

import type { Area, ImpactDashboardQuery, PlaceFilter } from "./query";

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
export type MetricRole = "kpi" | "comparison";

export type MetricSource = {
    name: string;
    url?: string;
    kind: "public" | "salesforce" | "hgSurvey";
    cadence: string;
};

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
    /** Learning & Education only: groups rows in the middle comparison chart. */
    lifeStage?: LifeStage;
    status: MetricStatus;
    /** Shown beneath "—" when a layer has no measure or data yet. */
    emptyHint?: string;
    source: MetricSource;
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
 * Complete server-computed payload handed from `src/app/impact/page.tsx` to
 * client dashboard components. Every sample-bearing field is gated through
 * `gateDashboardPayload` before serialization.
 */
export type ImpactDashboardPayload = {
    query: ImpactDashboardQuery;
    availableYears: string[];
    /** True if any rendered figure (promise, metric, dosage, or map) is sample data. */
    hasSampleData: boolean;
    promise: PromiseProgress | null;
    /** Keyed by `ImpactMetric.id`. */
    values: Record<string, MetricValue>;
    dosage: DosageSeries | null;
    mapData: MapNeighborhoodDatum[];
};

/** Six impact areas in display order (left rail on desktop, pills on phone). */
export const AREA_CONFIGS: readonly AreaConfig[] = [
    {
        id: "learning",
        badge: "LE",
        name: "Learning & Education",
        subtitle: "Early literacy, attendance & pathways",
        metricStatus: "defined",
        networkActivity: "Tutoring, after-school & family literacy partners",
        measuresSummary: "DESE/BPS baselines, BHG attendance & reading growth",
    },
    {
        id: "housing",
        badge: "HS",
        name: "Housing & Stability",
        subtitle: "Safe, lasting housing for families",
        metricStatus: "defined",
        networkActivity: "Emergency shelter diversion & housing navigation",
        measuresSummary: "BHG Salesforce intake, placement & 12-month retention",
    },
    {
        id: "economic",
        badge: "ES",
        name: "Economic Stability",
        subtitle: "Household income, benefits & savings",
        metricStatus: "needsDefinition",
        networkActivity: "Benefits navigation & financial coaching",
        measuresSummary: "Community poverty baseline; outcome measures pending",
    },
    {
        id: "health",
        badge: "HW",
        name: "Health & Wellness",
        subtitle: "Physical, behavioral & family health",
        metricStatus: "needsDefinition",
        networkActivity: "Care coordination & behavioral health referrals",
        measuresSummary: "Neighborhood health baseline; outcome measures pending",
    },
    {
        id: "workforce",
        badge: "WM",
        name: "Workforce & Mobility",
        subtitle: "Credentials, career pathways & wages",
        metricStatus: "needsDefinition",
        networkActivity: "Job training & career placement partners",
        measuresSummary: "Local labor baseline; outcome measures pending",
    },
    {
        id: "belonging",
        badge: "BL",
        name: "Belonging & Leadership",
        subtitle: "Family voice, civic power & community",
        metricStatus: "defined",
        networkActivity: "Parent leadership cohorts & neighborhood councils",
        measuresSummary: "BHG family survey & leadership participation",
    },
];

const PLACEHOLDER_PUBLIC_SOURCE: MetricSource = {
    name: "Public community baseline (pending #129)",
    kind: "public",
    cadence: "Annual",
};

const PLACEHOLDER_SF_SOURCE: MetricSource = {
    name: "Higher Ground Salesforce (pending #129)",
    kind: "salesforce",
    cadence: "Quarterly",
};

const PLACEHOLDER_SURVEY_SOURCE: MetricSource = {
    name: "Higher Ground family survey (pending #129)",
    kind: "hgSurvey",
    cadence: "Annual",
};

/**
 * Static metric registry across all 6 areas and 5 layers.
 * #129 swaps in live values keyed by `id` without modifying UI components.
 * Additional comparison rows (e.g. Learning lifeStage rows from PDF page 3)
 * can be appended here with `role: "comparison"`.
 */
export const IMPACT_METRICS: readonly ImpactMetric[] = [
    // ---- Learning & Education ----------------------------------------------
    {
        id: "learning.baseline",
        area: "learning",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "3rd-grade reading proficiency in focus neighborhoods",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "learning.reach",
        area: "learning",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "Students & families connected to learning partners",
        unit: "count",
        status: "defined",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "learning.dosage",
        area: "learning",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Median program days per month",
        unit: "days",
        status: "defined",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "learning.outcome",
        area: "learning",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "Students meeting attendance or literacy targets",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "learning.longitudinal",
        area: "learning",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "Sustained academic progress across school years",
        unit: "%",
        status: "defined",
        emptyHint: "Add a 12-month follow-up measure",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "learning.compare.early_readiness",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Kindergarten readiness",
        caption: "Children entering kindergarten ready to learn",
        unit: "%",
        lifeStage: "early",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "learning.compare.k12_reading",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "3rd-grade reading",
        caption: "Students meeting or exceeding grade-level reading",
        unit: "%",
        lifeStage: "k12",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "learning.compare.k12_attendance",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "Regular attendance",
        caption: "Students attending 90%+ of school days",
        unit: "%",
        lifeStage: "k12",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "learning.compare.pathways_grad",
        area: "learning",
        layer: "outcome",
        role: "comparison",
        label: "On-time graduation",
        caption: "4-year high school graduation rate",
        unit: "%",
        lifeStage: "pathways",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },

    // ---- Housing & Stability -----------------------------------------------
    {
        id: "housing.baseline",
        area: "housing",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "Rent-burdened households in focus neighborhoods",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "housing.reach",
        area: "housing",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "Families connected to housing navigation",
        unit: "count",
        status: "defined",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "housing.dosage",
        area: "housing",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Average case-management touchpoints",
        unit: "count",
        status: "defined",
        emptyHint: "Add service-intensity tracking",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "housing.outcome",
        area: "housing",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "Families placed in stable housing",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "housing.longitudinal",
        area: "housing",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "Families stably housed at 12 months",
        unit: "%",
        status: "defined",
        emptyHint: "Add a 12-month follow-up measure",
        source: PLACEHOLDER_SF_SOURCE,
    },

    // ---- Economic Stability ------------------------------------------------
    {
        id: "economic.baseline",
        area: "economic",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "Families below 200% federal poverty level",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "economic.reach",
        area: "economic",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "Families enrolled in economic supports",
        unit: "count",
        status: "defined",
        emptyHint: "Connect partner intake data",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "economic.dosage",
        area: "economic",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Coaching sessions per household",
        unit: "count",
        status: "needsDefinition",
        emptyHint: "Define economic dosage measure",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "economic.outcome",
        area: "economic",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "Outcome measure not yet defined",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "Needs definition with BHG partners",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "economic.longitudinal",
        area: "economic",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "Sustained household financial stability",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "Add a 12-month follow-up measure",
        source: PLACEHOLDER_SF_SOURCE,
    },

    // ---- Health & Wellness -------------------------------------------------
    {
        id: "health.baseline",
        area: "health",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "Neighborhood health disparity baseline",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "health.reach",
        area: "health",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "Families connected to health & wellness partners",
        unit: "count",
        status: "defined",
        emptyHint: "Connect partner referral data",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "health.dosage",
        area: "health",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Care visits or wellness sessions",
        unit: "count",
        status: "needsDefinition",
        emptyHint: "Define health dosage measure",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "health.outcome",
        area: "health",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "Outcome measure not yet defined",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "Needs definition with BHG partners",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "health.longitudinal",
        area: "health",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "Sustained health & wellness outcomes",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "Add a 12-month follow-up measure",
        source: PLACEHOLDER_SF_SOURCE,
    },

    // ---- Workforce & Mobility ----------------------------------------------
    {
        id: "workforce.baseline",
        area: "workforce",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "Working-age adults earning a living wage",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_PUBLIC_SOURCE,
    },
    {
        id: "workforce.reach",
        area: "workforce",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "Adults enrolled in workforce pathways",
        unit: "count",
        status: "defined",
        emptyHint: "Connect workforce partner data",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "workforce.dosage",
        area: "workforce",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Training hours or coaching sessions",
        unit: "count",
        status: "needsDefinition",
        emptyHint: "Define workforce dosage measure",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "workforce.outcome",
        area: "workforce",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "Outcome measure not yet defined",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "Needs definition with BHG partners",
        source: PLACEHOLDER_SF_SOURCE,
    },
    {
        id: "workforce.longitudinal",
        area: "workforce",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "12-month employment retention & wage growth",
        unit: "%",
        status: "needsDefinition",
        emptyHint: "Add a 12-month follow-up measure",
        source: PLACEHOLDER_SF_SOURCE,
    },

    // ---- Belonging & Leadership --------------------------------------------
    {
        id: "belonging.baseline",
        area: "belonging",
        layer: "baseline",
        role: "kpi",
        label: "Community baseline",
        caption: "Residents reporting strong community belonging",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_SURVEY_SOURCE,
    },
    {
        id: "belonging.reach",
        area: "belonging",
        layer: "reach",
        role: "kpi",
        label: "Network reach",
        caption: "Parents & residents active in leadership cohorts",
        unit: "count",
        status: "defined",
        source: PLACEHOLDER_SURVEY_SOURCE,
    },
    {
        id: "belonging.dosage",
        area: "belonging",
        layer: "dosage",
        role: "kpi",
        label: "Dosage",
        caption: "Convenings attended per participant",
        unit: "count",
        status: "defined",
        emptyHint: "Add participation tracking",
        source: PLACEHOLDER_SURVEY_SOURCE,
    },
    {
        id: "belonging.outcome",
        area: "belonging",
        layer: "outcome",
        role: "kpi",
        label: "Outcomes",
        caption: "Participants stepping into civic or school roles",
        unit: "%",
        status: "defined",
        source: PLACEHOLDER_SURVEY_SOURCE,
    },
    {
        id: "belonging.longitudinal",
        area: "belonging",
        layer: "longitudinal",
        role: "kpi",
        label: "Longitudinal impact",
        caption: "Multi-year leadership retention",
        unit: "%",
        status: "defined",
        emptyHint: "Add a 12-month follow-up measure",
        source: PLACEHOLDER_SURVEY_SOURCE,
    },
];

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
