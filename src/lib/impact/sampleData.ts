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

// Sample figures are the same for every place: inventing per-neighborhood
// differences would suggest real differences between neighborhoods.
function buildLearningValues(): Record<string, MetricValue> {
    const dosageDays = 9.4;
    const sayoScore = 3.95;

    return {
        "learning.baseline": {
            baseline: 40,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.reach": {
            network: 212,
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
            baseline: 74,
            network: 82,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.early_readiness": {
            baseline: 74,
            network: 80,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.k12_attendance": {
            baseline: 83,
            network: 91,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.k12_reading": {
            baseline: 40,
            network: 48,
            benchmark: 52,
            benchmarkLabel: "MA 2019 (52%)",
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.k12_math": {
            baseline: 41,
            network: 47,
            benchmark: 49,
            benchmarkLabel: "MA 2019 (49%)",
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.pathways_grad": {
            baseline: 74,
            network: 88,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
        "learning.compare.pathways_college": {
            baseline: 57,
            network: 70,
            sample: true,
            asOf: SAMPLE_AS_OF,
        },
    };
}

function buildLearningDosage(): DosageSeries {
    const low = 44;
    const mid = 61;
    const high = 79;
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
    area: ImpactDashboardQuery["area"]
): Record<string, MetricValue> {
    // Grounded in PDF page 3 figures; unpopulated layers and charts stay empty
    // rather than inventing bars.
    switch (area) {
        case "housing":
            return {
                "housing.baseline": {
                    baseline: 24,
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "economic":
            return {
                "economic.baseline": {
                    baseline: 38,
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "health":
            return {};
        case "workforce":
            return {
                "workforce.baseline": {
                    baseline: 12,
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "belonging":
            return {
                "belonging.reach": {
                    network: 50,
                    sample: true,
                    asOf: SAMPLE_AS_OF,
                },
            };
        case "learning":
            return buildLearningValues();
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
            ? buildLearningValues()
            : buildOtherAreaValues(query.area);

    const dosage =
        query.area === "learning" ? buildLearningDosage() : null;

    return {
        query,
        availableYears: [...AVAILABLE_YEARS],
        promise,
        values,
        dosage,
        mapData: buildSampleMapData(query.place),
    };
}
