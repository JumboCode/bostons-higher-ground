import assert from "node:assert/strict";
import test from "node:test";

import {
    formatMetricNumber,
    resolveKpiDisplay,
} from "../src/lib/impact/format";
import { getKpiMetricsForArea } from "../src/lib/impact/metrics";
import {
    DEFAULT_YEAR,
    IMPACT_AREAS,
    IMPACT_PLACES,
    type ImpactDashboardQuery,
} from "../src/lib/impact/query";
import { buildSampleDashboardPayload } from "../src/lib/impact/sampleData";
import { gateDashboardPayload } from "../src/lib/impact/sampleGate";

const PROD = { VERCEL_ENV: "production" };
const PREVIEW = { VERCEL_ENV: "preview" };

const queries: ImpactDashboardQuery[] = IMPACT_AREAS.flatMap((area) =>
    IMPACT_PLACES.map((place) => ({ area, place, year: DEFAULT_YEAR }))
);

test("production never shows a sample value, for every area and place", () => {
    for (const query of queries) {
        const label = `${query.area}/${query.place}`;
        const gated = gateDashboardPayload(
            buildSampleDashboardPayload(query),
            PROD
        );
        assert.equal(gated.hasSampleData, false, label);
        assert.equal(gated.promise, null, label);
        assert.equal(gated.dosage, null, label);
        assert.ok(
            Object.values(gated.values).every((v) => !v.sample),
            label
        );
        assert.ok(
            gated.mapData.every((d) => !d.sample),
            label
        );
        for (const metric of getKpiMetricsForArea(query.area)) {
            const display = resolveKpiDisplay(metric, gated.values[metric.id]);
            assert.equal(display.isSample, false, `${label} ${metric.id}`);
        }
    }
});

test("preview keeps sample values and labels them", () => {
    const raw = buildSampleDashboardPayload({
        area: "learning",
        place: "all",
        year: DEFAULT_YEAR,
    });
    const gated = gateDashboardPayload(raw, PREVIEW);
    assert.equal(gated.hasSampleData, true);
    assert.ok(Object.keys(raw.values).length > 0);
    assert.deepEqual(gated.values, raw.values); // nothing dropped
    assert.deepEqual(gated.dosage, raw.dosage);
    assert.deepEqual(gated.promise, raw.promise);
});

test("production keeps real values and treats a production build as production", () => {
    const raw = buildSampleDashboardPayload({
        area: "learning",
        place: "all",
        year: DEFAULT_YEAR,
    });
    const real = { network: 120, sample: false, asOf: "2026" };
    raw.values["learning.reach"] = real;
    for (const env of [PROD, { NODE_ENV: "production" }]) {
        const gated = gateDashboardPayload(raw, env);
        assert.deepEqual(gated.values, { "learning.reach": real });
        assert.equal(gated.hasSampleData, false);
    }
});

test("sample figures do not invent differences between places", () => {
    for (const area of IMPACT_AREAS) {
        const values = IMPACT_PLACES.map(
            (place) =>
                buildSampleDashboardPayload({ area, place, year: DEFAULT_YEAR })
                    .values
        );
        for (const v of values.slice(1)) assert.deepEqual(v, values[0], area);
    }
});

test("day counts round consistently", () => {
    assert.equal(formatMetricNumber(9.96, "days"), "10");
    assert.equal(formatMetricNumber(10, "days"), "10");
    assert.equal(formatMetricNumber(9.4, "days"), "9.4");
});
