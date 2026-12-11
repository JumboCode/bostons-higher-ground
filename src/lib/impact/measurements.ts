// #129: how each registry metric is measured. Client-safe, static.
//
// metrics.ts merges this into IMPACT_METRICS so every metric carries:
// - source: name, link, type (public / Salesforce / HG survey), BHG cadence
// - aggregation: "pointInTime" (that year only: rates such as proficiency,
//   attendance, share housed) or "cumulative" (through the end of the selected
//   year: running totals such as families housed to date, map Reach)
// - goodDirection: which way is good for families, so change arrows are
//   colored by good/bad rather than up/down
// - estimate: "acs5" for overlapping ACS 5-year estimates (no YoY arrow)
// Captions and statuses here replace the layout ticket's sample wording.

import type { GoodDirection } from "./change";
import type { ImpactMetric } from "./metrics";
import { SOURCES, type MetricSource } from "./sources";

export type Aggregation = "pointInTime" | "cumulative";

export type MetricMeasurement = {
    source: MetricSource;
    aggregation: Aggregation;
    goodDirection: GoodDirection;
    estimate?: "acs5";
} & Partial<
    Pick<ImpactMetric, "label" | "caption" | "status" | "emptyHint" | "unit">
>;

const pit = "pointInTime" as const;
const cum = "cumulative" as const;

export const METRIC_MEASUREMENTS: Record<string, MetricMeasurement> = {
    // ---- Learning & Education ----------------------------------------------
    "learning.baseline": {
        source: SOURCES.mcas,
        aggregation: pit,
        goodDirection: "up",
        caption: "of students in grades 3–8 meet or exceed ELA expectations",
    },
    "learning.reach": {
        source: SOURCES.sfEducation,
        aggregation: cum,
        goodDirection: "up",
        caption: "BHG students on file (education tables)",
    },
    "learning.dosage": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
        emptyHint: "dosage needs a check-in source (not in Salesforce yet)",
    },
    "learning.outcome": {
        source: SOURCES.sayo,
        aggregation: pit,
        goodDirection: "up",
        emptyHint: "SAYO source to be confirmed with BHG",
    },
    "learning.longitudinal": {
        source: SOURCES.followUp,
        aggregation: cum,
        goodDirection: "up",
    },
    "learning.compare.early_literacy": {
        source: SOURCES.earlyLiteracy,
        aggregation: pit,
        goodDirection: "up",
        status: "needsDefinition",
        caption: "No public district series yet",
    },
    "learning.compare.early_readiness": {
        source: SOURCES.kReadiness,
        aggregation: pit,
        goodDirection: "up",
        status: "needsDefinition",
        caption: "No public DESE series yet",
    },
    "learning.compare.k12_attendance": {
        source: SOURCES.attendance,
        aggregation: pit,
        goodDirection: "up",
        caption: "Share attending 90%+ of school days (not chronically absent)",
    },
    "learning.compare.k12_reading": {
        source: SOURCES.mcas,
        aggregation: pit,
        goodDirection: "up",
        caption: "MCAS ELA grades 3–8, meeting or exceeding",
    },
    "learning.compare.k12_math": {
        source: SOURCES.mcas,
        aggregation: pit,
        goodDirection: "up",
        caption: "MCAS math grades 3–8, meeting or exceeding",
    },
    "learning.compare.pathways_grad": {
        source: SOURCES.graduation,
        aggregation: pit,
        goodDirection: "up",
        caption: "4-year cohort graduation rate",
    },
    "learning.compare.pathways_college": {
        source: SOURCES.college,
        aggregation: pit,
        goodDirection: "up",
        caption: "Graduates enrolled in college by March",
    },
    "learning.detail.chronic_absence": {
        source: SOURCES.attendance,
        aggregation: pit,
        goodDirection: "down",
    },

    // ---- Housing & Stability -----------------------------------------------
    "housing.baseline": {
        source: SOURCES.acs,
        aggregation: pit,
        goodDirection: "up",
        estimate: "acs5",
        caption: "of occupied homes are owner-occupied",
    },
    "housing.reach": {
        source: SOURCES.sfHousing,
        aggregation: cum,
        goodDirection: "up",
        caption: "families served by BHG through the end of the year",
    },
    "housing.dosage": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
    },
    "housing.outcome": {
        source: SOURCES.sfHousing,
        aggregation: pit,
        goodDirection: "up",
        caption: "of families who joined that year were housed by year end",
    },
    "housing.longitudinal": {
        source: SOURCES.followUp,
        aggregation: cum,
        goodDirection: "up",
    },
    "housing.detail.families_housed_to_date": {
        source: SOURCES.sfHousing,
        aggregation: cum,
        goodDirection: "up",
    },
    "housing.detail.families_housed_year": {
        source: SOURCES.sfHousing,
        aggregation: pit,
        goodDirection: "up",
    },
    "housing.detail.students_housed": {
        emptyHint: "student count isn't syncing from Salesforce yet",
        source: SOURCES.sfHousing,
        aggregation: cum,
        goodDirection: "up",
    },
    "housing.detail.schools_served": {
        emptyHint: "school isn't syncing from Salesforce yet",
        source: SOURCES.sfHousing,
        aggregation: cum,
        goodDirection: "up",
    },
    "housing.detail.housing_sources": {
        source: SOURCES.sfHousing,
        aggregation: cum,
        goodDirection: "none",
    },
    "housing.detail.homeless_students": {
        source: SOURCES.homelessStudents,
        aggregation: pit,
        goodDirection: "down",
    },
    "housing.detail.evictions": {
        source: SOURCES.evictions,
        aggregation: pit,
        goodDirection: "down",
    },

    // ---- Economic Stability ------------------------------------------------
    "economic.baseline": {
        source: SOURCES.acs,
        aggregation: pit,
        goodDirection: "down",
        estimate: "acs5",
        caption: "of households earn under $25K a year",
    },
    "economic.reach": {
        source: SOURCES.sfPrograms,
        aggregation: cum,
        goodDirection: "up",
    },
    "economic.dosage": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
    },
    "economic.outcome": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },
    "economic.longitudinal": {
        source: SOURCES.followUp,
        aggregation: cum,
        goodDirection: "up",
    },
    "economic.detail.poverty": {
        source: SOURCES.acs,
        aggregation: pit,
        goodDirection: "down",
        estimate: "acs5",
    },
    "economic.detail.emergency_savings": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },
    "economic.detail.basic_expenses": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },

    // ---- Health & Wellness -------------------------------------------------
    "health.baseline": {
        source: SOURCES.acs,
        aggregation: pit,
        goodDirection: "down",
        estimate: "acs5",
        caption: "of residents have no health insurance",
    },
    "health.reach": {
        source: SOURCES.sfPrograms,
        aggregation: cum,
        goodDirection: "up",
    },
    "health.dosage": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
    },
    "health.outcome": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },
    "health.longitudinal": {
        source: SOURCES.followUp,
        aggregation: cum,
        goodDirection: "up",
    },
    "health.detail.chronic_disease": {
        source: SOURCES.health,
        aggregation: pit,
        goodDirection: "down",
    },
    "health.detail.wellbeing": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },

    // ---- Workforce & Mobility ----------------------------------------------
    "workforce.baseline": {
        source: SOURCES.laus,
        aggregation: pit,
        goodDirection: "down",
        caption: "Boston unemployment rate (annual average)",
    },
    "workforce.reach": {
        source: SOURCES.sfPrograms,
        aggregation: cum,
        goodDirection: "up",
    },
    "workforce.dosage": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
    },
    "workforce.outcome": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
    },
    "workforce.longitudinal": {
        source: SOURCES.followUp,
        aggregation: cum,
        goodDirection: "up",
    },
    "workforce.detail.bachelors_plus": {
        source: SOURCES.acs,
        aggregation: pit,
        goodDirection: "up",
        estimate: "acs5",
    },
    "workforce.detail.labor_force_participation": {
        source: SOURCES.laus,
        aggregation: pit,
        goodDirection: "up",
    },

    // ---- Belonging & Leadership --------------------------------------------
    "belonging.baseline": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
        status: "needsDefinition",
        emptyHint: "social connection survey needs definition",
    },
    "belonging.reach": {
        source: SOURCES.sfPrograms,
        aggregation: cum,
        goodDirection: "up",
    },
    "belonging.dosage": {
        source: SOURCES.sfPrograms,
        aggregation: pit,
        goodDirection: "up",
    },
    "belonging.outcome": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },
    "belonging.longitudinal": {
        source: SOURCES.followUp,
        aggregation: cum,
        goodDirection: "up",
    },
    "belonging.detail.social_connection": {
        source: SOURCES.hgSurvey,
        aggregation: pit,
        goodDirection: "up",
    },
};

type DetailMetric = Omit<
    ImpactMetric,
    "source" | "aggregation" | "goodDirection" | "estimate"
>;

const detail = (
    id: string,
    area: ImpactMetric["area"],
    label: string,
    caption: string,
    unit: ImpactMetric["unit"],
    extra: Partial<DetailMetric> = {}
): DetailMetric => ({
    id,
    area,
    layer: "baseline",
    role: "detail",
    label,
    caption,
    unit,
    status: "defined",
    ...extra,
});

/**
 * Metrics #129 adds next to the five KPI cards: BHG's own Salesforce housing
 * metrics (Brandy: "students and families housed, schools served, source of
 * housing") and the other public baselines / HG survey measures from BHG's
 * data-source tables.
 */
export const DETAIL_METRICS: readonly DetailMetric[] = [
    detail(
        "learning.detail.chronic_absence",
        "learning",
        "Chronic absenteeism",
        "Students missing 10%+ of school days",
        "%"
    ),
    detail(
        "housing.detail.families_housed_to_date",
        "housing",
        "Families housed to date",
        "Distinct families with a housing date through year end",
        "count",
        { layer: "outcome" }
    ),
    detail(
        "housing.detail.families_housed_year",
        "housing",
        "Families housed this year",
        "Distinct families first housed during the year",
        "count",
        { layer: "outcome" }
    ),
    detail(
        "housing.detail.students_housed",
        "housing",
        "Students in housed families",
        "Children in families housed through year end",
        "count",
        { layer: "outcome" }
    ),
    detail(
        "housing.detail.schools_served",
        "housing",
        "Schools served",
        "Distinct schools of families served through year end",
        "count",
        { layer: "reach" }
    ),
    detail(
        "housing.detail.housing_sources",
        "housing",
        "Source of housing",
        "Share of housed families by housing source",
        "%",
        { layer: "outcome" }
    ),
    detail(
        "housing.detail.homeless_students",
        "housing",
        "Homeless students (statewide)",
        "MA public school students identified under McKinney-Vento",
        "count"
    ),
    detail(
        "housing.detail.evictions",
        "housing",
        "Eviction filings",
        "MA Trial Court summary process filings",
        "count",
        { emptyHint: "load MA Trial Court filings" }
    ),
    detail(
        "economic.detail.poverty",
        "economic",
        "Poverty rate",
        "Residents below the federal poverty line",
        "%"
    ),
    detail(
        "economic.detail.emergency_savings",
        "economic",
        "Emergency savings",
        "Families with a savings cushion (HG survey)",
        "%",
        { status: "needsDefinition", layer: "outcome" }
    ),
    detail(
        "economic.detail.basic_expenses",
        "economic",
        "Able to meet basic expenses",
        "Monthly basics covered without borrowing (HG survey)",
        "%",
        { status: "needsDefinition", layer: "outcome" }
    ),
    detail(
        "health.detail.chronic_disease",
        "health",
        "Chronic disease and life expectancy",
        "BPHC / MA DPH / CDC PLACES",
        "%",
        { emptyHint: "load CDC PLACES tract estimates" }
    ),
    detail(
        "health.detail.wellbeing",
        "health",
        "Self-reported wellbeing",
        "Family wellbeing (HG survey)",
        "%",
        { status: "needsDefinition", layer: "outcome" }
    ),
    detail(
        "workforce.detail.bachelors_plus",
        "workforce",
        "Bachelor's degree or higher",
        "Adults 25+ (educational attainment)",
        "%"
    ),
    detail(
        "workforce.detail.labor_force_participation",
        "workforce",
        "Labor force participation",
        "Adults in the labor force",
        "%",
        { emptyHint: "load DER / ACS participation" }
    ),
    detail(
        "belonging.detail.social_connection",
        "belonging",
        "Social connection",
        "Families reporting strong social connection (HG survey)",
        "%",
        { status: "needsDefinition" }
    ),
];
