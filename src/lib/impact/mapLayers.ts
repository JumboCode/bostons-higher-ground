// Pure map-layer math for the /impact heat map (#129 follow-up, #128 contract).
// Client-safe: no geo, d3 or server imports.
//
// One HG color ramp (light pink -> deep berry, IMPACT.colors) for every layer:
// - Need: the area's community baseline for the selected year.
// - Reach: BHG families / students, cumulative through the selected year.
// - Gap: need percentile minus reach percentile across the places on the map.
// Privacy: a suppressed reach (1-9) never gets a color or a number, and never
// feeds Gap, so Gap can't be used to recover it.

import { english, type Translate } from "./i18n/translate";
import { IMPACT } from "./mapShared";
import type { MapNeighborhoodDatum } from "./metrics";

export type MapMode = "need" | "reach" | "gap";

export const MAP_MODES: { id: MapMode; label: string }[] = [
    { id: "need", label: "Need" },
    { id: "reach", label: "Reach" },
    { id: "gap", label: "Gap" },
];

/** The single HG ramp used by every layer and the legend. */
export const HEAT_RAMP: readonly string[] = IMPACT.colors;
/** Focus places with no value for the layer. */
export const NO_DATA_FILL = "#E9E2E0";
/** Places outside BHG's focus area (kept quiet). */
export const QUIET_FILL = "#F6F1EF";

/** Rank among the values, 0 (lowest) to 1 (highest). */
function percentile(value: number, all: number[]): number {
    if (all.length < 2) return 0.5;
    return all.filter((v) => v < value).length / (all.length - 1);
}

/** Per-place value for a layer; places without a publishable value are absent. */
export function layerValues(
    data: readonly MapNeighborhoodDatum[],
    mode: MapMode
): Map<string, number> {
    const need = new Map<string, number>();
    const reach = new Map<string, number>();
    for (const d of data) {
        if (d.baseline != null) need.set(d.place, d.baseline);
        if (d.network != null && !d.suppressed) reach.set(d.place, d.network);
    }
    if (mode === "need") return need;
    if (mode === "reach") return reach;
    const needs = [...need.values()];
    const reaches = [...reach.values()];
    const gap = new Map<string, number>();
    for (const [place, n] of need) {
        const r = reach.get(place);
        if (r == null) continue;
        gap.set(place, percentile(n, needs) - percentile(r, reaches));
    }
    return gap;
}

/** Ramp index 0-4 for a value, scaled across the values on the map. */
export function rampIndex(
    value: number,
    all: readonly number[],
    mode: MapMode
): number {
    if (mode === "gap") return Math.round(((value + 1) / 2) * 4);
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    if (hi === lo) return 2;
    return Math.round(((value - lo) / (hi - lo)) * 4);
}

/** Fill for a place: its ramp color, or null when it has no value. */
export function heatFill(
    place: string,
    values: ReadonlyMap<string, number>,
    mode: MapMode
): string | null {
    const v = values.get(place);
    if (v == null) return null;
    return HEAT_RAMP[rampIndex(v, [...values.values()], mode)];
}

export function gapLabel(g: number | undefined): string {
    if (g == null) return "n/a";
    return g > 0.25 ? "high" : g < -0.25 ? "low" : "medium";
}

/** "Roxbury: Need 29% · Reach 58 · Gap high": one line per layer, suppression-safe. */
export function hoverSummary(
    data: readonly MapNeighborhoodDatum[],
    place: string,
    t: Translate = english
): string {
    const d = data.find((x) => x.place === place);
    const need =
        d?.baseline != null
            ? t("Need {n}%", { n: Math.round(d.baseline * 10) / 10 })
            : t("Need: no data");
    const reach = d?.suppressed
        ? t("Reach: under 10")
        : d?.network != null
          ? t("Reach {n}", { n: d.network.toLocaleString("en-US") })
          : t("Reach: no data");
    const gap = t("Gap {level}", {
        level: t(gapLabel(layerValues(data, "gap").get(place))),
    });
    return `${place}: ${need} · ${reach} · ${gap}`;
}
