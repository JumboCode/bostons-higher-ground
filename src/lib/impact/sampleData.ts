// Server-side sample data provider for the /impact Village Promise dashboard.
//
// Populates `RawImpactDashboardPayload` from the Higher Ground Impact Dashboard
// Design PDF (pages 1 & 3) so the layout ticket can render realistic data in
// development and preview environments.
//
// IMPORTANT: Every figure produced here is marked `sample: true` so
// `gateDashboardPayload` (sampleGate.ts) strips 100% of sample values in
// production. Ticket #129 swaps in real Salesforce and public datasets without
// changing UI components.

import type {
    DosageSeries,
    MapNeighborhoodDatum,
    MetricValue,
    PromiseProgress,
    RawImpactDashboardPayload,
} from "./metrics";
import {
    AVAILABLE_YEARS,
    type ImpactDashboardQuery,
    type PlaceFilter,
} from "./query";

const SAMPLE_AS_OF = "2026-06-01";

/** Deterministic place adjustment so switching neighborhoods updates sample figures. */
const PLACE_PCT_OFFSET: Record<PlaceFilter, number> = {
    all: 0,
    Roxbury: -2,
    Dorchester: 1,
    Mattapan: -1,
    Massachusetts: 4,
};

const PLACE_COUNT_SCALE: Record<PlaceFilter, number> = {
    all: 1,
    Roxbury: 0.42,
    Dorchester: 0.37,
    Mattapan: 0.21,
    Massachusetts: 1,
};

function clampPct(value: number): number {
    return Math.max(0, Math.min(100, Math.round(value)));
}

function shiftPct(base: number, place: PlaceFilter): number {
    return clampPct(base + PLACE_PCT_OFFSET[place]);
}

function scaleCount(base: number, place: PlaceFilter): number {
    return Math.max(10, Math.round(base * PLACE_COUNT_SCALE[place]));
}

function buildLearningValues(place: PlaceFilter): Record<string, MetricValue> {
    const dosageDays =
        place === "all"
            ? 9.4
            : Number((9.4 + PLACE_PCT_OFFSET[place] * 0.2).toFixed(1));
    const sayoScore =
        place === "all"
            ? 3.95
            : Number(
                  Math.min(
                      4,
                      Math.max(3.5, 3.95 + PLACE_PCT_OFFSET[place] * 0.01)
                  ).toFixed(2)
              );

    return {
        "learning.baseline": {
            baseline: shiftPct(40, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.reach": {
            network: scaleCount(212, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.dosage": {
            network: dosageDays,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.outcome": {
            network: sayoScore,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        // Longitudinal intentionally has no value yet ("—" + "add a 12-month follow-up measure").
        "learning.compare.early_literacy": {
            baseline: shiftPct(74, place),
            network: shiftPct(82, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.early_readiness": {
            baseline: shiftPct(74, place),
            network: shiftPct(80, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.k12_attendance": {
            baseline: shiftPct(83, place),
            network: shiftPct(91, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.k12_reading": {
            baseline: shiftPct(40, place),
            network: shiftPct(48, place),
            benchmark: 52,
            benchmarkLabel: "MA 2019 (52%)",
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.k12_math": {
            baseline: shiftPct(41, place),
            network: shiftPct(47, place),
            benchmark: 49,
            benchmarkLabel: "MA 2019 (49%)",
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.pathways_grad": {
            baseline: shiftPct(74, place),
            network: shiftPct(88, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.pathways_college": {
            baseline: shiftPct(57, place),
            network: shiftPct(70, place),
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
    };
}

function buildLearningDosage(place: PlaceFilter): DosageSeries {
    const low = shiftPct(44, place);
    const mid = shiftPct(61, place);
    const high = shiftPct(79, place);
    return {
        area: "learning",
        metricLabel: "Program days per month",
        buckets: [
            {
                bucket: "1-5",
                label: "1–5",
                outcomePct: low,
                networkSharePct: 41,
            },
            {
                bucket: "6-11",
                label: "6–11",
                outcomePct: mid,
                networkSharePct: 36,
            },
            {
                bucket: "12+",
                label: "12+",
                outcomePct: high,
                networkSharePct: 23,
            },
        ],
        deltaPoints: high - low,
        sample: true,
        asOf: SAMPLE_AS_OF,
    };
}

function buildOtherAreaValues(
    area: ImpactDashboardQuery["area"],
    place: PlaceFilter
): Record<string, MetricValue> {
    // Grounded in PDF page 3 figures; unpopulated layers and charts stay empty
    // rather than inventing bars.
    switch (area) {
        case "housing":
            return {
                "housing.baseline": {
                    baseline: shiftPct(24, place),
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "economic":
            return {
                "economic.baseline": {
                    baseline: shiftPct(38, place),
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "health":
            return {};
        case "workforce":
            return {
                "workforce.baseline": {
                    baseline: shiftPct(12, place),
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "belonging":
            return {
                "belonging.reach": {
                    network: scaleCount(50, place),
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "learning":
            return buildLearningValues(place);
    }
}

function buildSampleMapData(place: PlaceFilter): MapNeighborhoodDatum[] {
    const all: MapNeighborhoodDatum[] = [
        { place: "Roxbury", baseline: 78, network: 64, sample: true },
        { place: "Dorchester", baseline: 72, network: 58, sample: true },
        { place: "Mattapan", baseline: 69, network: 51, sample: true },
    ];
    if (place === "all" || place === "Massachusetts") return all;
    return all.filter((d) => d.place === place);
}

/**
 * Assemble an ungated sample dashboard payload for the given URL query.
 * Always pass the return value through `gateDashboardPayload` before rendering.
 */
export function buildSampleDashboardPayload(
    query: ImpactDashboardQuery
): RawImpactDashboardPayload {
    const promise: PromiseProgress = {
        currentCount: null,
        goal: 10000,
        startYear: 2026,
        endYear: 2035,
        sample: true,
        asOf: SAMPLE_AS_OF,
    };

    const values =
        query.area === "learning"
            ? buildLearningValues(query.place)
            : buildOtherAreaValues(query.area, query.place);

    const dosage =
        query.area === "learning" ? buildLearningDosage(query.place) : null;

    return {
        query,
        availableYears: [...AVAILABLE_YEARS],
        promise,
        values,
        dosage,
        mapData: buildSampleMapData(query.place),
    };
}
