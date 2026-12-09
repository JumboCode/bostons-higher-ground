// Where every /impact number comes from (#129). Client-safe, static.
//
// Nicole asked for a table showing which variable comes from where; the page
// renders this as the "Sources" section under the dashboard. Cadence wording
// reuses BHG's reporting cadence table.

export const CADENCES = [
    "monthly",
    "quarterly",
    "twice yearly",
    "annually",
    "every 3–5 years",
] as const;
export type Cadence = (typeof CADENCES)[number];

export type SourceKind = "public" | "salesforce" | "hgSurvey";

export const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
    public: "Public",
    salesforce: "Salesforce",
    hgSurvey: "HG survey",
};

export type MetricSource = {
    name: string;
    url?: string;
    kind: SourceKind;
    cadence: Cadence;
    /** What the figure covers, e.g. geography or definition caveats. */
    note?: string;
};

const E2C = "https://educationtocareer.data.mass.gov/d";

export const SOURCES = {
    mcas: {
        name: "DESE MCAS achievement results (grades 3–8)",
        url: `${E2C}/i9w6-niyt`,
        kind: "public",
        cadence: "annually",
        note: "Boston Public Schools district rate (DESE does not publish by neighborhood); statewide for Massachusetts.",
    },
    attendance: {
        name: "DESE student attendance (chronic absenteeism)",
        url: `${E2C}/ak6h-9k7x`,
        kind: "public",
        cadence: "annually",
        note: "End-of-year, all students. Boston district rate; statewide for Massachusetts.",
    },
    graduation: {
        name: "DESE 4-year cohort graduation rate",
        url: `${E2C}/n2xa-p822`,
        kind: "public",
        cadence: "annually",
        note: "Boston district rate; statewide for Massachusetts.",
    },
    college: {
        name: "DESE high school graduates attending college",
        url: `${E2C}/kgrx-cg4a`,
        kind: "public",
        cadence: "annually",
        note: "Share of graduates enrolled in any college by March after graduation.",
    },
    kReadiness: {
        name: "DESE kindergarten readiness (not yet published by DESE)",
        url: "https://www.doe.mass.edu/",
        kind: "public",
        cadence: "annually",
        note: "No public DESE kindergarten-readiness series was found; needs a source decision with BHG.",
    },
    earlyLiteracy: {
        name: "Early literacy screening (no public district series yet)",
        url: "https://educationtocareer.data.mass.gov/stories/s/fjsb-cxmh",
        kind: "public",
        cadence: "annually",
        note: "DESE has published only a statewide data story; needs a source decision with BHG.",
    },
    homelessStudents: {
        name: "DESE McKinney-Vento homeless student program data",
        url: "https://www.doe.mass.edu/sfs/mv/",
        kind: "public",
        cadence: "annually",
        note: "Statewide count only; DESE does not publish Boston neighborhood counts.",
    },
    evictions: {
        name: "MA Trial Court eviction (summary process) filings",
        url: "https://www.mass.gov/info-details/trial-court-dashboards",
        kind: "public",
        cadence: "monthly",
        note: "Dashboard only; not yet loaded into the snapshot.",
    },
    acs: {
        name: "U.S. Census ACS 5-year estimates via Boston Planning Dept. neighborhood estimates",
        url: "https://data.boston.gov/dataset/2025-boston-population-estimates-neighborhood-level",
        kind: "public",
        cadence: "annually",
        note: "ACS 2019–2023 5-year estimates. Overlapping 5-year periods are not compared year over year.",
    },
    laus: {
        name: "MA Dept. of Economic Research / BLS Local Area Unemployment Statistics",
        url: "https://lmi.dua.eol.mass.gov/lmi/LaborForceAndUnemployment",
        kind: "public",
        cadence: "monthly",
        note: "Boston city annual average (not published by neighborhood).",
    },
    health: {
        name: "BPHC Health of Boston, MA DPH and CDC PLACES",
        url: "https://www.cdc.gov/places/",
        kind: "public",
        cadence: "annually",
        note: "Not yet loaded into the snapshot.",
    },
    sfHousing: {
        name: "Higher Ground Salesforce (housing records)",
        kind: "salesforce",
        cadence: "monthly",
        note: "Distinct families (by Family ID). Housed = a valid housing date. Groups under 10 are hidden.",
    },
    sfEducation: {
        name: "Higher Ground education tables (student roster and attendance)",
        kind: "salesforce",
        cadence: "twice yearly",
        note: "Distinct students on file. Rows carry no dates, so the year filter does not apply.",
    },
    sfPrograms: {
        name: "Higher Ground program records (Salesforce)",
        kind: "salesforce",
        cadence: "quarterly",
        note: "Not yet tracked in Salesforce.",
    },
    sayo: {
        name: "SAYO after-school survey (program partners)",
        kind: "hgSurvey",
        cadence: "twice yearly",
        note: "Figure from BHG's PDF; source to be confirmed with BHG.",
    },
    hgSurvey: {
        name: "Higher Ground family survey (not yet fielded)",
        kind: "hgSurvey",
        cadence: "annually",
    },
    followUp: {
        name: "Higher Ground 12–24 month follow-up (not yet defined)",
        kind: "salesforce",
        cadence: "every 3–5 years",
    },
} as const satisfies Record<string, MetricSource>;
