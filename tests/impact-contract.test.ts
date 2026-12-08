import assert from "node:assert/strict";
import test from "node:test";

import {
    AREA_CONFIGS,
    getAreaConfig,
    getComparisonMetricsForArea,
    getKpiMetricsForArea,
    IMPACT_LAYERS,
    IMPACT_METRICS,
    type ImpactDashboardPayload,
} from "../src/lib/impact/metrics";
import {
    DEFAULT_AREA,
    DEFAULT_IMPACT_QUERY,
    DEFAULT_PLACE,
    DEFAULT_YEAR,
    IMPACT_AREAS,
    IMPACT_PLACES,
    impactDashboardHref,
    parseImpactQuery,
} from "../src/lib/impact/query";
import {
    gateDashboardPayload,
    gateMetricValues,
    gateSample,
    isProductionEnv,
} from "../src/lib/impact/sampleGate";

test("parseImpactQuery returns defaults for empty, unknown, or legacy params", () => {
    assert.deepEqual(parseImpactQuery({}), DEFAULT_IMPACT_QUERY);
    assert.deepEqual(
        parseImpactQuery({
            area: "unknown",
            place: "Narnia",
            year: "1999",
        }),
        DEFAULT_IMPACT_QUERY
    );
});

test("parseImpactQuery accepts valid params case-insensitively and handles arrays", () => {
    assert.deepEqual(
        parseImpactQuery({
            area: "Housing",
            place: "roxbury",
            year: DEFAULT_YEAR,
        }),
        { area: "housing", place: "Roxbury", year: DEFAULT_YEAR }
    );
    assert.deepEqual(
        parseImpactQuery(
            {
                area: ["belonging", "learning"],
                place: ["MASSACHUSETTS"],
                year: ["2025"],
            },
            { availableYears: ["2025", "2026"], defaultYear: "2026" }
        ),
        { area: "belonging", place: "Massachusetts", year: "2025" }
    );
});

test("impactDashboardHref omits defaults and round-trips with parseImpactQuery", () => {
    assert.equal(impactDashboardHref({}), "/impact");
    assert.equal(
        impactDashboardHref({
            area: DEFAULT_AREA,
            place: DEFAULT_PLACE,
            year: DEFAULT_YEAR,
        }),
        "/impact"
    );
    assert.equal(
        impactDashboardHref({ place: "Dorchester" }),
        "/impact?place=Dorchester"
    );
    assert.equal(
        impactDashboardHref(
            { area: "housing", place: "Mattapan", year: "2025" },
            DEFAULT_IMPACT_QUERY,
            "2026"
        ),
        "/impact?area=housing&place=Mattapan&year=2025"
    );

    // Switching back to defaults strips the params cleanly.
    const current = {
        area: "housing" as const,
        place: "Roxbury" as const,
        year: "2025",
    };
    assert.equal(
        impactDashboardHref({ place: "all" }, current, "2026"),
        "/impact?area=housing&year=2025"
    );

    // Round-trip check.
    const href = impactDashboardHref(
        { area: "workforce", place: "Massachusetts", year: "2025" },
        DEFAULT_IMPACT_QUERY,
        "2026"
    );
    const params = Object.fromEntries(new URL(href, "http://local").searchParams);
    assert.deepEqual(
        parseImpactQuery(params, {
            availableYears: ["2025", "2026"],
            defaultYear: "2026",
        }),
        { area: "workforce", place: "Massachusetts", year: "2025" }
    );
});

test("place filter keeps Massachusetts last for Boston-centric ordering", () => {
    assert.equal(IMPACT_PLACES[0], "all");
    assert.equal(IMPACT_PLACES[IMPACT_PLACES.length - 1], "Massachusetts");
});

test("metric registry covers all 6 areas and all 5 KPI layers with unique IDs", () => {
    assert.deepEqual(
        AREA_CONFIGS.map((a) => a.id),
        [...IMPACT_AREAS]
    );

    const ids = IMPACT_METRICS.map((m) => m.id);
    assert.equal(new Set(ids).size, ids.length, "metric IDs must be unique");

    for (const area of IMPACT_AREAS) {
        assert.equal(getAreaConfig(area).id, area);
        const kpis = getKpiMetricsForArea(area);
        assert.deepEqual(
            kpis.map((m) => m.layer),
            [...IMPACT_LAYERS],
            `${area} must define one KPI metric per layer in framework order`
        );
    }

    // lifeStage is Learning-only.
    for (const metric of IMPACT_METRICS) {
        if (metric.lifeStage) {
            assert.equal(metric.area, "learning");
        }
    }
    assert.ok(getComparisonMetricsForArea("learning").length > 0);

    // Economic, Health, and Workforce outcomes are marked needsDefinition.
    for (const area of ["economic", "health", "workforce"] as const) {
        const outcome = getKpiMetricsForArea(area).find(
            (m) => m.layer === "outcome"
        );
        assert.equal(outcome?.status, "needsDefinition");
        assert.equal(getAreaConfig(area).metricStatus, "needsDefinition");
    }
});

test("sample gate strips all sample values in production and preserves real data", () => {
    assert.equal(isProductionEnv({ VERCEL_ENV: "production" }), true);
    assert.equal(isProductionEnv({ NODE_ENV: "production" }), true);
    assert.equal(
        isProductionEnv({ VERCEL_ENV: "preview", NODE_ENV: "production" }),
        false
    );
    assert.equal(isProductionEnv({ NODE_ENV: "development" }), false);

    const sampleItem = { value: 42, sample: true };
    const realItem = { value: 42, sample: false };
    assert.equal(gateSample(sampleItem, { VERCEL_ENV: "production" }), null);
    assert.equal(gateSample(realItem, { VERCEL_ENV: "production" }), realItem);
    assert.equal(gateSample(sampleItem, { VERCEL_ENV: "preview" }), sampleItem);

    const gatedValues = gateMetricValues(
        {
            "learning.baseline": {
                baseline: 38,
                sample: true,
                asOf: "2026-01-01",
            },
            "housing.outcome": {
                network: 74,
                sample: false,
                asOf: "2026-01-01",
            },
        },
        { VERCEL_ENV: "production" }
    );
    assert.deepEqual(Object.keys(gatedValues), ["housing.outcome"]);

    const payload: ImpactDashboardPayload = {
        query: DEFAULT_IMPACT_QUERY,
        availableYears: ["2026"],
        hasSampleData: true,
        promise: {
            currentCount: 1240,
            goal: 10000,
            startYear: 2026,
            endYear: 2035,
            sample: true,
            asOf: "2026-01-01",
        },
        values: {
            "learning.baseline": {
                baseline: 38,
                sample: true,
                asOf: "2026-01-01",
            },
            "housing.outcome": {
                network: 74,
                sample: false,
                asOf: "2026-01-01",
            },
        },
        dosage: {
            area: "learning",
            metricLabel: "Meeting attendance target",
            buckets: [
                {
                    bucket: "1-5",
                    label: "1–5 days/mo",
                    outcomePct: 45,
                    networkSharePct: 30,
                },
                {
                    bucket: "6-11",
                    label: "6–11 days/mo",
                    outcomePct: 64,
                    networkSharePct: 42,
                },
                {
                    bucket: "12+",
                    label: "12+ days/mo",
                    outcomePct: 80,
                    networkSharePct: 28,
                },
            ],
            deltaPoints: 35,
            sample: true,
            asOf: "2026-01-01",
        },
        mapData: [
            { place: "Roxbury", baseline: 36, network: 68, sample: true },
            { place: "Dorchester", baseline: 41, network: 72, sample: false },
        ],
    };

    const prodPayload = gateDashboardPayload(payload, {
        VERCEL_ENV: "production",
    });
    assert.equal(prodPayload.promise, null);
    assert.equal(prodPayload.dosage, null);
    assert.deepEqual(Object.keys(prodPayload.values), ["housing.outcome"]);
    assert.deepEqual(
        prodPayload.mapData.map((d) => d.place),
        ["Dorchester"]
    );
    assert.equal(prodPayload.hasSampleData, false);

    const previewPayload = gateDashboardPayload(payload, {
        VERCEL_ENV: "preview",
    });
    assert.equal(previewPayload.promise?.currentCount, 1240);
    assert.equal(previewPayload.dosage?.deltaPoints, 35);
    assert.equal(Object.keys(previewPayload.values).length, 2);
    assert.equal(previewPayload.mapData.length, 2);
    assert.equal(previewPayload.hasSampleData, true);
});
