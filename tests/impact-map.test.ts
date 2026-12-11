import assert from "node:assert/strict";
import test from "node:test";

import {
    HEAT_RAMP,
    heatFill,
    hoverSummary,
    layerValues,
    rampIndex,
} from "../src/lib/impact/mapLayers";
import { IMPACT } from "../src/lib/impact/mapShared";
import type { MapNeighborhoodDatum } from "../src/lib/impact/metrics";
import {
    publicRound,
    type NetworkHousingRow,
} from "../src/lib/impact/networkData";
import { PUBLIC_SNAPSHOT } from "../src/lib/impact/publicBaselines";
import {
    buildImpactDashboardPayload,
    type ImpactDataInputs,
} from "../src/lib/impact/realData";

const datum = (
    place: string,
    baseline: number | null,
    network: number | null,
    suppressed = false
): MapNeighborhoodDatum => ({ place, baseline, network, suppressed, sample: false });

const DATA = [
    datum("Roxbury", 40, 50),
    datum("Dorchester", 30, 20),
    datum("Mattapan", 20, null, true),
];

let next = 0;
const fam = (
    n: number,
    intakeYear: number,
    city: string,
    zipCode: string
): NetworkHousingRow[] =>
    Array.from({ length: n }, () => ({
        familyId: `M${++next}`,
        intakeDate: `${intakeYear}-03-01`,
        dateHoused: null,
        currentStatus: "active",
        sourceOfHousing: null,
        city,
        zipCode,
        school: null,
        studentCount: null,
    }));

const inputs = (housing: NetworkHousingRow[]): ImpactDataInputs => ({
    housing,
    education: { students: [], attendance: [] },
    snapshot: PUBLIC_SNAPSHOT,
    today: "2026-12-09",
});

test("map uses only Higher Ground's ramp, light pink to deep berry", () => {
    assert.deepEqual([...HEAT_RAMP], IMPACT.colors);
    assert.equal(HEAT_RAMP[0], "#FBD9E0");
    assert.equal(HEAT_RAMP[4], "#86203A");
    for (const mode of ["need", "reach", "gap"] as const) {
        const values = layerValues(DATA, mode);
        for (const place of values.keys())
            assert.ok(HEAT_RAMP.includes(heatFill(place, values, mode)!));
    }
});

test("ramp spreads values across the places shown", () => {
    const need = layerValues(DATA, "need");
    assert.equal(heatFill("Roxbury", need, "need"), HEAT_RAMP[4]);
    assert.equal(heatFill("Mattapan", need, "need"), HEAT_RAMP[0]);
    assert.equal(rampIndex(5, [5, 5], "need"), 2);
});

test("a suppressed reach gets no color, no number, and never feeds Gap", () => {
    const reach = layerValues(DATA, "reach");
    assert.equal(reach.has("Mattapan"), false);
    assert.equal(heatFill("Mattapan", reach, "reach"), null);
    assert.equal(layerValues(DATA, "gap").has("Mattapan"), false);
    assert.match(hoverSummary(DATA, "Mattapan"), /Reach: under 10/);
    assert.doesNotMatch(hoverSummary(DATA, "Mattapan"), /Gap (high|low|medium)/);
});

test("gap is need rank minus reach rank", () => {
    const gap = layerValues(DATA, "gap");
    assert.equal(gap.get("Roxbury"), 0); // high need, high reach
    // needs rank 1, .5, 0; reaches (Mattapan suppressed, left out) rank 1, 0
    assert.equal(gap.get("Dorchester"), 0.5);
});

test("the map follows the year filter: Reach is cumulative through the year", () => {
    const housing = [
        ...fam(12, 2019, "Roxbury", "02119"),
        ...fam(15, 2024, "Roxbury", "02119"),
    ];
    const at = (year: string) =>
        buildImpactDashboardPayload({ area: "housing", year }, inputs(housing))
            .mapData.find((d) => d.place === "Roxbury")!.network;
    assert.equal(at("2019"), publicRound(12));
    assert.equal(at("2024"), publicRound(27));
});

test("statewide view maps reach by town and leaves small towns out", () => {
    const housing = [
        ...fam(14, 2023, "Roxbury", "02119"),
        ...fam(11, 2023, "Worcester", "01604"),
        ...fam(3, 2023, "Lowell", "01852"),
    ];
    const p = buildImpactDashboardPayload(
        { area: "housing", place: "Massachusetts", year: "2024" },
        inputs(housing)
    );
    const town = (name: string) => p.mapData.find((d) => d.place === name);
    assert.equal(town("Boston")?.network, publicRound(14));
    assert.equal(town("Worcester")?.network, publicRound(11));
    // Not listed at all: a hidden ring would say "at least 1 family here".
    assert.equal(town("Lowell"), undefined);
    assert.ok(p.mapData.every((d) => d.baseline == null));
});
