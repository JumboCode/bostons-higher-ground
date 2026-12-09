// Refreshes the checked-in public baseline snapshot used by /impact (#129):
//   src/lib/impact/data/public-baselines.json
//
// Run:  node --import tsx scripts/refresh-public-baselines.ts
//
// Every figure comes from a public source listed below and keeps its own
// source year. Nothing is estimated or filled in here: a value a source does
// not publish is simply absent, and the page shows it as missing.
// Most sources update once a year, so re-run after DESE / Census / LAUS
// releases, review the JSON diff, bump SNAPSHOT_VERSION and commit.
//
// Sources
// - DESE (MA Dept. of Elementary and Secondary Education), Education-to-Career
//   open data (Socrata): MCAS achievement, student attendance, 4-year
//   graduation rate, college attendance of high school graduates.
// - DESE Student and Family Support, McKinney-Vento homeless student program
//   data (statewide totals; DESE does not publish district counts on that page).
// - MA Dept. of Economic Research / BLS Local Area Unemployment Statistics
//   (LAUS): Boston city annual average unemployment rate.
// - City of Boston Planning Department neighborhood estimates (Analyze Boston),
//   characteristics from ACS 2019–2023 5-year estimates: homeownership,
//   poverty, household income, health insurance, educational attainment.

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

export const SNAPSHOT_VERSION = 1;
const FIRST_SNAPSHOT_YEAR = 2015;

const OUT = resolve(
    import.meta.dirname ?? __dirname,
    "../src/lib/impact/data/public-baselines.json"
);

const E2C = "https://educationtocareer.data.mass.gov/resource";
const BOSTON = "00350000";
const STATE = "00000000";

export type Geo =
    | "Boston"
    | "Massachusetts"
    | "Roxbury"
    | "Dorchester"
    | "Mattapan"
    | "all";

export type SnapshotPoint = {
    geo: Geo;
    /** Calendar year the value describes (school year ending, class year, ACS end year). */
    year: number;
    value: number;
    /** Group size behind the figure when the source publishes it. */
    n?: number;
    /** Human label for "what year is this", e.g. "MCAS 2026". */
    label: string;
    /** ACS 5-year estimates: the period they cover, e.g. "2019–2023". */
    range?: string;
};

export type SnapshotSeries = {
    title: string;
    unit: "%" | "count";
    sourceUrl: string;
    points: SnapshotPoint[];
};

async function json<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, init);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return (await res.json()) as T;
}

async function soql<T>(id: string, params: Record<string, string>) {
    const qs = new URLSearchParams(params);
    return json<T[]>(`${E2C}/${id}.json?${qs}`);
}

const pct = (v: string | number) => Math.round(Number(v) * 1000) / 10;
const geoOf = (code: string): Geo => (code === BOSTON ? "Boston" : "Massachusetts");
const schoolYear = (sy: number) => `${sy - 1}–${String(sy).slice(2)}`;

async function mcas(subject: "ELA" | "MATH"): Promise<SnapshotSeries> {
    type Row = { sy: string; org_code: string; m_plus_e_pct: string; stu_cnt: string };
    const rows = await soql<Row>("i9w6-niyt", {
        $select: "sy,org_code,m_plus_e_pct,stu_cnt",
        $where: `org_code in('${BOSTON}','${STATE}') and subject_code='${subject}' and stu_grp='All Students' and test_grade='ALL (03-08)'`,
        $order: "sy",
        $limit: "500",
    });
    return {
        title: `MCAS grades 3–8 ${subject === "ELA" ? "ELA" : "math"}: meeting or exceeding expectations`,
        unit: "%",
        sourceUrl: "https://educationtocareer.data.mass.gov/d/i9w6-niyt",
        points: rows.map((r) => ({
            geo: geoOf(r.org_code),
            year: Number(r.sy),
            value: pct(r.m_plus_e_pct),
            n: Number(r.stu_cnt),
            label: `MCAS ${r.sy}`,
        })),
    };
}

async function chronicAbsence(): Promise<SnapshotSeries> {
    type Row = { sy: string; org_code: string; pct_chron_abs_10: string };
    const rows = await soql<Row>("ak6h-9k7x", {
        $select: "sy,org_code,pct_chron_abs_10",
        $where: `org_code in('${BOSTON}','${STATE}') and stu_grp='All Students' and attend_period='End of Year'`,
        $order: "sy",
        $limit: "500",
    });
    return {
        title: "Chronically absent (missed 10%+ of school days), end of year",
        unit: "%",
        sourceUrl: "https://educationtocareer.data.mass.gov/d/ak6h-9k7x",
        points: rows.map((r) => ({
            geo: geoOf(r.org_code),
            year: Number(r.sy),
            value: pct(r.pct_chron_abs_10),
            label: `Attendance ${schoolYear(Number(r.sy))}`,
        })),
    };
}

async function graduation(): Promise<SnapshotSeries> {
    type Row = { sy: string; org_code: string; grad_pct: string; cohort_cnt: string };
    const rows = await soql<Row>("n2xa-p822", {
        $select: "sy,org_code,grad_pct,cohort_cnt",
        // DESE labels the district rate "Adjusted Cohort" and the statewide
        // row "4-Year Graduation Rate"; both are the 4-year cohort rate.
        $where: `stu_grp='All Students' and ((org_code='${BOSTON}' and grad_rate_type='4-Year Adjusted Cohort Graduation Rate') or (org_code='${STATE}' and grad_rate_type='4-Year Graduation Rate'))`,
        $order: "sy",
        $limit: "500",
    });
    return {
        title: "4-year adjusted cohort graduation rate",
        unit: "%",
        sourceUrl: "https://educationtocareer.data.mass.gov/d/n2xa-p822",
        points: rows.map((r) => ({
            geo: geoOf(r.org_code),
            year: Number(r.sy),
            value: pct(r.grad_pct),
            n: Number(r.cohort_cnt),
            label: `Class of ${r.sy}`,
        })),
    };
}

async function college(): Promise<SnapshotSeries> {
    type Row = { sy: string; org_code: string; attend_coll_pct: string; hs_grad_cnt: string };
    const rows = await soql<Row>("kgrx-cg4a", {
        $select: "sy,org_code,attend_coll_pct,hs_grad_cnt",
        $where: `org_code in('${BOSTON}','${STATE}') and stu_grp='All Students' and attend_range='March' and in_out_state='All Colleges and Universities' and percent_by='High School Grad'`,
        $order: "sy",
        $limit: "500",
    });
    return {
        title: "High school graduates enrolled in college by March after graduating",
        unit: "%",
        sourceUrl: "https://educationtocareer.data.mass.gov/d/kgrx-cg4a",
        points: rows.map((r) => ({
            geo: geoOf(r.org_code),
            year: Number(r.sy),
            value: pct(r.attend_coll_pct),
            n: Number(r.hs_grad_cnt),
            label: `Class of ${r.sy}`,
        })),
    };
}

async function homelessStudents(): Promise<SnapshotSeries> {
    const points: SnapshotPoint[] = [];
    for (let sy = 2019; sy <= new Date().getFullYear() + 1; sy++) {
        const page = `${sy - 1}-${String(sy).slice(2)}`;
        const res = await fetch(`https://www.doe.mass.edu/sfs/mv/${page}data.html`);
        if (!res.ok) continue; // DESE only keeps recent years at this URL
        const html = await res.text();
        const tables = html.match(/<table[\s\S]*?<\/table>/g) ?? [];
        // Table 2: homeless students enrolled by grade; last row is the total.
        const rows = tables[1]?.match(/<tr[\s\S]*?<\/tr>/g) ?? [];
        const cells = (rows.at(-1)?.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/g) ?? []).map(
            (c) => c.replace(/<[^>]+>/g, "").replace(/[^\d]/g, "")
        );
        const total = Number(cells.at(-1));
        if (!Number.isFinite(total) || total <= 0) continue;
        points.push({
            geo: "Massachusetts",
            year: sy,
            value: total,
            label: `McKinney-Vento ${schoolYear(sy)}`,
        });
    }
    return {
        title: "Homeless students enrolled in MA public schools (McKinney-Vento)",
        unit: "count",
        sourceUrl: "https://www.doe.mass.edu/sfs/mv/",
        points,
    };
}

async function unemployment(): Promise<SnapshotSeries> {
    type Resp = {
        status: string;
        Results: { series: { data: { year: string; period: string; value: string }[] }[] };
    };
    const body = await json<Resp>("https://api.bls.gov/publicAPI/v2/timeseries/data/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            seriesid: ["LAUCT250700000000003"],
            startyear: "2018",
            endyear: String(new Date().getFullYear()),
            annualaverage: true,
        }),
    });
    const data = body.Results.series[0]?.data ?? [];
    return {
        title: "Unemployment rate, Boston city, annual average",
        unit: "%",
        sourceUrl: "https://lmi.dua.eol.mass.gov/lmi/LaborForceAndUnemployment",
        points: data
            .filter((d) => d.period === "M13")
            .map((d) => ({
                geo: "Boston" as const,
                year: Number(d.year),
                value: Number(d.value),
                label: `LAUS ${d.year} annual average`,
            }))
            .sort((a, b) => a.year - b.year),
    };
}

const BPDA_CSV =
    "https://data.boston.gov/dataset/d2ece0af-e0ad-42e4-b280-bd0aa1561ed0/resource/72e35ab6-da31-451a-94b1-a1b126a47aed/download/boston_population_estimates_2025_neighborhood_level.csv";
const BPDA_PAGE =
    "https://data.boston.gov/dataset/2025-boston-population-estimates-neighborhood-level";
/** Characteristics are from the ACS 2019–2023 5-year estimates (dataset notes). */
const ACS_RANGE = "2019–2023";
const ACS_END_YEAR = 2023;

function parseCsv(text: string): Record<string, string>[] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = "";
    let quoted = false;
    const endCell = () => {
        row.push(cell);
        cell = "";
    };
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') {
                cell += '"';
                i++;
            } else if (c === '"') quoted = false;
            else cell += c;
        } else if (c === '"') quoted = true;
        else if (c === ",") endCell();
        else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i++;
            endCell();
            rows.push(row);
            row = [];
        } else cell += c;
    }
    if (cell || row.length) {
        endCell();
        rows.push(row);
    }
    const [head, ...body] = rows.filter((r) => r.length > 1);
    const keys = head.map((h) => h.replace(/^\uFEFF/, "").trim().toLowerCase());
    return body.map((r) =>
        Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""]))
    );
}

async function acsNeighborhoods(): Promise<Record<string, SnapshotSeries>> {
    const res = await fetch(BPDA_CSV);
    if (!res.ok) throw new Error(`${res.status} ${BPDA_CSV}`);
    const rows = parseCsv(await res.text());
    const focus = ["Roxbury", "Dorchester", "Mattapan"] as const;
    const num = (r: Record<string, string>, k: string) => Number(r[k] ?? 0) || 0;
    const sum = (r: Record<string, string>, ks: string[]) => ks.reduce((s, k) => s + num(r, k), 0);
    const cols = Object.keys(rows[0] ?? {});
    const like = (re: RegExp) => cols.filter((c) => re.test(c));

    const measures: Record<string, { title: string; part: (r: Record<string, string>) => number; whole: (r: Record<string, string>) => number }> = {
        homeownership: {
            title: "Owner-occupied share of occupied housing units",
            part: (r) => num(r, "housing_b25042_002e"),
            whole: (r) => num(r, "housing_b25042_001e"),
        },
        poverty: {
            title: "People below the poverty line",
            part: (r) => num(r, "income_b17001_002e"),
            whole: (r) => num(r, "income_b17001_001e"),
        },
        householdsUnder25k: {
            title: "Households with income under $25,000",
            part: (r) =>
                sum(r, [
                    "income_b19037_lt10k",
                    "income_b19037_10k_to_14999",
                    "income_b19037_15k_to_19999",
                    "income_b19037_20k_to_24999",
                ]),
            whole: (r) => num(r, "income_b19037_001e"),
        },
        uninsured: {
            title: "People without health insurance",
            part: (r) => sum(r, like(/^income_b27001_.*_nhc$/)),
            whole: (r) => num(r, "income_b27001_001e"),
        },
        bachelorsPlus: {
            title: "Adults 25+ with a bachelor's degree or higher",
            part: (r) => sum(r, ["education_b15003_022e", "education_b15003_gradprofdegree"]),
            whole: (r) => num(r, "education_b15003_001e"),
        },
    };

    const out: Record<string, SnapshotSeries> = {};
    for (const [key, m] of Object.entries(measures)) {
        const points: SnapshotPoint[] = [];
        let partAll = 0;
        let wholeAll = 0;
        for (const hood of focus) {
            const r = rows.find((x) => x.name === hood);
            if (!r) continue;
            const part = m.part(r);
            const whole = m.whole(r);
            if (!(whole > 0)) continue;
            partAll += part;
            wholeAll += whole;
            points.push({
                geo: hood,
                year: ACS_END_YEAR,
                value: Math.round((part / whole) * 1000) / 10,
                label: `ACS ${ACS_RANGE} (5-yr)`,
                range: ACS_RANGE,
            });
        }
        if (wholeAll > 0)
            points.push({
                geo: "all",
                year: ACS_END_YEAR,
                value: Math.round((partAll / wholeAll) * 1000) / 10,
                label: `ACS ${ACS_RANGE} (5-yr)`,
                range: ACS_RANGE,
            });
        out[`acs.${key}`] = { title: m.title, unit: "%", sourceUrl: BPDA_PAGE, points };
    }
    return out;
}

export async function buildSnapshot() {
    const series: Record<string, SnapshotSeries> = {
        "dese.mcasEla38": await mcas("ELA"),
        "dese.mcasMath38": await mcas("MATH"),
        "dese.chronicAbsence": await chronicAbsence(),
        "dese.graduation4yr": await graduation(),
        "dese.collegeByMarch": await college(),
        "dese.homelessStudents": await homelessStudents(),
        "der.unemployment": await unemployment(),
        ...(await acsNeighborhoods()),
    };
    // The dashboard's earliest year is 2018; keep a few earlier years for context.
    for (const s of Object.values(series))
        s.points = s.points.filter((p) => p.year >= FIRST_SNAPSHOT_YEAR);
    return {
        version: SNAPSHOT_VERSION,
        retrieved: new Date().toISOString().slice(0, 10),
        series,
    };
}

if (process.argv[1]?.endsWith("refresh-public-baselines.ts")) {
    buildSnapshot()
        .then((snapshot) => {
            writeFileSync(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
            for (const [id, s] of Object.entries(snapshot.series))
                console.log(`${id}: ${s.points.length} points`);
            console.log(`wrote ${OUT}`);
        })
        .catch((err) => {
            console.error(err);
            process.exit(1);
        });
}
