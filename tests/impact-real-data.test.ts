import assert from "node:assert/strict";
import test from "node:test";

import { MIN_GROUP_SIZE } from "../src/lib/chart-definitions";
import {
    IMPACT_METRICS,
    getKpiMetricsForArea,
    type ImpactMetric,
} from "../src/lib/impact/metrics";
import {
    housingYearStats,
    OTHER_SOURCES,
    publicRound,
    sourceBreakdown,
    type NetworkHousingRow,
} from "../src/lib/impact/networkData";
import { PUBLIC_SNAPSHOT } from "../src/lib/impact/publicBaselines";
import {
    availableYearsFor,
    buildImpactDashboardPayload,
    type ImpactDataInputs,
} from "../src/lib/impact/realData";
import { gateDashboardPayload } from "../src/lib/impact/sampleGate";
import { CADENCES } from "../src/lib/impact/sources";

const TODAY = "2026-12-09";

let next = 0;
/** `n` distinct Roxbury families joining in `intakeYear`, housed in `housedYear`. */
function families(
    n: number,
    intakeYear: number,
    housedYear: number | null,
    extra: Partial<NetworkHousingRow> = {}
): NetworkHousingRow[] {
    return Array.from({ length: n }, () => {
        next++;
        return {
            familyId: `F${next}`,
            intakeDate: `${intakeYear}-03-01`,
            dateHoused: housedYear ? `${housedYear}-09-01` : null,
            currentStatus: housedYear ? "housed" : "active",
            sourceOfHousing: housedYear ? "Section 8" : null,
            city: "Roxbury",
            zipCode: "02119",
            school: `School ${next % 3}`,
            studentCount: 2,
            ...extra,
        };
    });
}

const HOUSING: NetworkHousingRow[] = [
    ...families(12, 2018, 2019),
    ...families(15, 2023, 2024),
    ...families(20, 2024, 2025),
    ...families(11, 2025, null),
    // Mattapan: a group under 10 that must stay suppressed.
    ...families(4, 2022, 2023, { city: "Mattapan", zipCode: "02126" }),
];

const inputs = (over: Partial<ImpactDataInputs> = {}): ImpactDataInputs => ({
    housing: HOUSING,
    education: { students: [], attendance: [] },
    snapshot: PUBLIC_SNAPSHOT,
    today: TODAY,
    ...over,
});

test("every registry metric records its source, cadence, and year handling", () => {
    for (const m of IMPACT_METRICS) {
        assert.ok(m.source?.name, `${m.id}: source name`);
        assert.ok(
            ["public", "salesforce", "hgSurvey"].includes(m.source.kind),
            `${m.id}: source type`
        );
        assert.ok(
            (CADENCES as readonly string[]).includes(m.source.cadence),
            `${m.id}: cadence uses BHG wording`
        );
        assert.ok(
            m.aggregation === "pointInTime" || m.aggregation === "cumulative",
            `${m.id}: aggregation`
        );
        assert.ok(["up", "down", "none"].includes(m.goodDirection), m.id);
        if (m.source.kind === "public" && m.status === "defined")
            assert.ok(m.source.url, `${m.id}: public sources link out`);
    }
    const byId = (id: string) => IMPACT_METRICS.find((m) => m.id === id)!;
    // Running totals are cumulative; rates are that year only.
    assert.equal(byId("housing.detail.families_housed_to_date").aggregation, "cumulative");
    assert.equal(byId("housing.reach").aggregation, "cumulative");
    assert.equal(byId("housing.outcome").aggregation, "pointInTime");
    assert.equal(byId("learning.compare.k12_reading").aggregation, "pointInTime");
    assert.equal(byId("learning.compare.k12_attendance").aggregation, "pointInTime");
    assert.equal(byId("learning.detail.chronic_absence").goodDirection, "down");
    // HG survey measures don't exist yet: never faked.
    for (const id of [
        "economic.detail.emergency_savings",
        "economic.detail.basic_expenses",
        "health.detail.wellbeing",
        "belonging.detail.social_connection",
    ]) {
        assert.equal(byId(id).status, "needsDefinition", id);
        assert.equal(byId(id).source.kind, "hgSurvey", id);
    }
    // Five KPI layers per area still hold (layout contract from #127).
    for (const area of ["learning", "housing"] as const)
        assert.equal(getKpiMetricsForArea(area).length, 5);
});

test("cumulative figures run through the year; point-in-time figures use only that year", () => {
    const y2024 = housingYearStats(HOUSING, "Roxbury", 2024, TODAY);
    const y2025 = housingYearStats(HOUSING, "Roxbury", 2025, TODAY);
    // Cumulative: everyone served / housed through the end of the year.
    assert.equal(y2024.familiesServed.value, publicRound(12 + 15 + 20));
    assert.equal(y2025.familiesServed.value, publicRound(12 + 15 + 20 + 11));
    assert.equal(y2024.familiesHousedToDate.value, publicRound(12 + 15));
    assert.equal(y2025.familiesHousedToDate.value, publicRound(12 + 15 + 20));
    // Withheld: a second rounded count of the same families (see networkData).
    assert.equal(y2025.studentsHoused.value, null);
    assert.equal(y2025.studentsHoused.suppressed, false);
    // Point-in-time: only that year's housings.
    assert.equal(y2024.familiesHousedInYear.value, 15);
    assert.equal(y2025.familiesHousedInYear.value, 20);
    // Share housed: of the 20 families who joined in 2024, none housed by the
    // end of 2024; of 2023's 15, all housed in 2024 (after 2023 ended).
    assert.equal(y2024.shareHoused.value, null); // 0 of 20 -> 0% is withheld
    assert.equal(housingYearStats(HOUSING, "Roxbury", 2018, TODAY).familiesServed.value, publicRound(12));
    // A small neighborhood group is suppressed, never shown as a number.
    const matt = housingYearStats(HOUSING, "Mattapan", 2025, TODAY);
    assert.equal(matt.familiesServed.value, null);
    assert.equal(matt.familiesServed.suppressed, true);
    assert.equal(matt.schoolsServed.value, null);
});

test("the year filter changes the numbers and the map's cumulative reach", () => {
    // Roxbury: "all" is withheld here because Mattapan (4 families) is hidden.
    const p2019 = buildImpactDashboardPayload(
        { area: "housing", place: "Roxbury", year: "2019" },
        inputs()
    );
    const p2025 = buildImpactDashboardPayload(
        { area: "housing", place: "Roxbury", year: "2025" },
        inputs()
    );
    assert.equal(p2019.query.year, "2019");
    assert.notEqual(
        p2019.values["housing.reach"].network,
        p2025.values["housing.reach"].network
    );
    const roxbury = (p: typeof p2019) => p.mapData.find((d) => d.place === "Roxbury")!;
    assert.equal(roxbury(p2019).network, publicRound(12));
    assert.equal(roxbury(p2025).network, publicRound(58));
    assert.ok(roxbury(p2025).network! >= roxbury(p2019).network!);
    const mattapan = p2025.mapData.find((d) => d.place === "Mattapan")!;
    assert.equal(mattapan.network, null);
    assert.equal(mattapan.suppressed, true);
    // Every housed family has the same source: 100% would reveal that the
    // rest is 0, so the breakdown is withheld rather than published.
    assert.equal(p2025.breakdowns?.["housing.detail.housing_sources"], undefined);
    assert.equal(
        p2025.values["housing.detail.housing_sources"].unavailableReason,
        "suppressed"
    );
});

test("change arrows: cumulative counts compare with the previous year when safe", () => {
    const p = buildImpactDashboardPayload(
        { area: "housing", place: "Roxbury", year: "2025" },
        inputs()
    );
    const toDate = p.values["housing.detail.families_housed_to_date"];
    // Published 47 -> 45 and 27 -> 25; the arrow compares published values.
    assert.equal(toDate.network, 45);
    assert.equal(toDate.changeUnit, "%"); // count -> percent change
    assert.equal(toDate.change, Math.round(((45 - 25) / 25) * 100));
    assert.equal(toDate.changeGood, true);
    // 3 families joining in 2026 would be revealed by a +3 change: withheld.
    const extra = [...HOUSING, ...families(3, 2026, null)];
    const p26 = buildImpactDashboardPayload(
        { area: "housing", place: "Roxbury", year: "2026" },
        inputs({ housing: extra })
    );
    assert.equal(p26.values["housing.reach"].network, publicRound(61));
    assert.equal(p26.values["housing.reach"].change, undefined); // +3 families
});

test("public baselines carry their own year and ACS values never get arrows", () => {
    const learning = buildImpactDashboardPayload({ year: "2026" }, inputs());
    const ela = learning.values["learning.baseline"];
    assert.equal(ela.asOfLabel, "MCAS 2026");
    assert.equal(ela.geography, "Boston Public Schools (district)");
    assert.equal(typeof ela.baseline, "number");
    assert.equal(ela.changeUnit, "pts");

    // A year DESE hasn't published yet falls back to the latest, labeled.
    const later = buildImpactDashboardPayload(
        { year: "2027" },
        inputs({ today: "2027-02-01" })
    );
    assert.equal(later.query.year, "2027");
    assert.equal(later.values["learning.baseline"].asOfLabel, "MCAS 2026");

    const housing = buildImpactDashboardPayload({ area: "housing" }, inputs());
    const own = housing.values["housing.baseline"];
    assert.equal(own.range, "2019–2023");
    assert.equal(own.change, undefined);
    assert.equal(own.unavailableReason, undefined);
});

test("years offered: current year by default, none without data", () => {
    assert.deepEqual(availableYearsFor("housing", inputs()).at(-1), "2018");
    assert.equal(availableYearsFor("housing", inputs())[0], "2026");
    assert.equal(availableYearsFor("learning", inputs()).at(-1), "2020");
    // ACS-only areas start at the ACS end year.
    assert.equal(availableYearsFor("health", inputs()).at(-1), "2023");
    const p = buildImpactDashboardPayload({ area: "health", year: "2019" }, inputs());
    assert.equal(p.query.year, "2026"); // 2019 has no data for Health
    assert.equal(p.defaultYear, "2026");
});

test("production shows no sample values; real values survive the gate", () => {
    const prod = { VERCEL_ENV: "production" };
    for (const area of ["learning", "housing", "economic", "health", "workforce", "belonging"]) {
        const gated = gateDashboardPayload(
            buildImpactDashboardPayload({ area }, inputs()),
            prod
        );
        assert.equal(gated.hasSampleData, false, area);
        assert.equal(gated.promise, null);
        assert.ok(Object.values(gated.values).every((v) => !v.sample));
        assert.ok(gated.mapData.every((d) => !d.sample));
    }
    const housing = gateDashboardPayload(
        buildImpactDashboardPayload({ area: "housing" }, inputs()),
        prod
    );
    // "all" = Roxbury + Dorchester + Mattapan = 58 + 4 families served. The
    // map shows Roxbury (60) and hides Mattapan (4), so "all" is withheld too:
    // otherwise "all" minus Roxbury would bound the hidden 4.
    assert.equal(housing.values["housing.reach"].network, null);
    assert.equal(housing.values["housing.reach"].unavailableReason, "suppressed");
});

test("small groups stay hidden in the housing source breakdown", () => {
    const values = [
        ...Array(30).fill("Section 8"),
        ...Array(12).fill("Private market"),
        ...Array(4).fill("Family"),
    ];
    const items = sourceBreakdown(values);
    // "Family" (4) is pooled; the pool must itself clear the threshold, so the
    // smallest shown category is folded in with it.
    assert.ok(items.every((i) => i.label !== "Family"));
    const other = items.find((i) => i.label === OTHER_SOURCES);
    assert.ok(other);
    assert.equal(sourceBreakdown(Array(MIN_GROUP_SIZE - 1).fill("x")).length, 0);
});

test("metrics without data show why instead of a number", () => {
    const p = buildImpactDashboardPayload({ area: "economic" }, inputs());
    const missing = (id: string) => p.values[id]?.unavailableReason;
    assert.equal(missing("economic.detail.emergency_savings"), "needsDefinition");
    assert.equal(missing("economic.reach"), "noData");
    const metric = IMPACT_METRICS.find((m) => m.id === "economic.outcome") as ImpactMetric;
    assert.equal(metric.status, "needsDefinition");
});

test("Salesforce fields that aren't syncing show no data, never 0", () => {
    const bare = HOUSING.map((r) => ({ ...r, school: null, studentCount: null }));
    const stats = housingYearStats(bare, "Roxbury", 2025, TODAY);
    assert.equal(stats.schoolsServed.value, null);
    assert.equal(stats.schoolsServed.suppressed, false);
    assert.equal(stats.studentsHoused.value, null);
    const p = buildImpactDashboardPayload(
        { area: "housing", place: "Roxbury", year: "2025" },
        inputs({ housing: bare })
    );
    assert.equal(p.values["housing.detail.schools_served"].unavailableReason, "noData");
});

test("an ACS 5-year estimate answers for the years it covers, labeled with its range", () => {
    const p2019 = buildImpactDashboardPayload({ area: "housing", year: "2019" }, inputs());
    assert.equal(p2019.values["housing.baseline"].range, "2019–2023");
    const p2018 = buildImpactDashboardPayload({ area: "housing", year: "2018" }, inputs());
    assert.equal(p2018.values["housing.baseline"].baseline, null);
    assert.equal(p2018.values["housing.baseline"].unavailableReason, "noData");
});
