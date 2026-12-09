"use client";

import { useState } from "react";

import {
    getAreaConfig,
    type ImpactMapSlotProps,
    type MapNeighborhoodDatum,
} from "@/lib/impact/metrics";
import type { PlaceFilter } from "@/lib/impact/query";

type MapMode = "need" | "reach" | "gap";

const MODE_LABELS: { id: MapMode; label: string }[] = [
    { id: "need", label: "Need" },
    { id: "reach", label: "Reach" },
    { id: "gap", label: "Gap" },
];

type TileSpec = {
    row: number;
    col: number;
    neighborhood: "Roxbury" | "Dorchester" | "Mattapan";
    intensity: 0 | 1 | 2 | 3 | 4;
    isTract817?: boolean;
};

// Schematic tract tile layout inspired by PDF pages 1 & 2 (Roxbury / Dorchester / Mattapan).
const SCHEMATIC_TILES: readonly TileSpec[] = [
    // Row 0
    { row: 0, col: 1, neighborhood: "Roxbury", intensity: 2 },
    { row: 0, col: 2, neighborhood: "Roxbury", intensity: 4 },
    { row: 0, col: 3, neighborhood: "Roxbury", intensity: 3 },
    { row: 0, col: 4, neighborhood: "Dorchester", intensity: 2 },
    { row: 0, col: 5, neighborhood: "Dorchester", intensity: 3 },
    { row: 0, col: 6, neighborhood: "Dorchester", intensity: 2 },
    // Row 1 (cols 0..8)
    { row: 1, col: 0, neighborhood: "Roxbury", intensity: 2 },
    { row: 1, col: 1, neighborhood: "Roxbury", intensity: 2 },
    { row: 1, col: 2, neighborhood: "Roxbury", intensity: 3, isTract817: true },
    { row: 1, col: 3, neighborhood: "Roxbury", intensity: 2 },
    { row: 1, col: 4, neighborhood: "Dorchester", intensity: 4 },
    { row: 1, col: 5, neighborhood: "Dorchester", intensity: 2 },
    { row: 1, col: 6, neighborhood: "Dorchester", intensity: 3 },
    { row: 1, col: 7, neighborhood: "Dorchester", intensity: 3 },
    { row: 1, col: 8, neighborhood: "Dorchester", intensity: 1 },
    // Row 2 (cols 0..9 — far-right tile at col 9)
    { row: 2, col: 0, neighborhood: "Roxbury", intensity: 1 },
    { row: 2, col: 1, neighborhood: "Roxbury", intensity: 3 },
    { row: 2, col: 2, neighborhood: "Roxbury", intensity: 2 },
    { row: 2, col: 3, neighborhood: "Roxbury", intensity: 4 },
    { row: 2, col: 4, neighborhood: "Dorchester", intensity: 3 },
    { row: 2, col: 5, neighborhood: "Dorchester", intensity: 1 },
    { row: 2, col: 6, neighborhood: "Dorchester", intensity: 3 },
    { row: 2, col: 7, neighborhood: "Dorchester", intensity: 2 },
    { row: 2, col: 8, neighborhood: "Dorchester", intensity: 4 },
    { row: 2, col: 9, neighborhood: "Dorchester", intensity: 3 },
    // Row 3
    { row: 3, col: 1, neighborhood: "Roxbury", intensity: 3 },
    { row: 3, col: 2, neighborhood: "Roxbury", intensity: 2 },
    { row: 3, col: 3, neighborhood: "Roxbury", intensity: 4 },
    { row: 3, col: 4, neighborhood: "Dorchester", intensity: 2 },
    { row: 3, col: 5, neighborhood: "Dorchester", intensity: 3 },
    { row: 3, col: 6, neighborhood: "Dorchester", intensity: 2 },
    { row: 3, col: 7, neighborhood: "Dorchester", intensity: 2 },
    { row: 3, col: 8, neighborhood: "Dorchester", intensity: 3 },
    // Row 4
    { row: 4, col: 2, neighborhood: "Mattapan", intensity: 4 },
    { row: 4, col: 3, neighborhood: "Mattapan", intensity: 3 },
    { row: 4, col: 4, neighborhood: "Mattapan", intensity: 4 },
    { row: 4, col: 5, neighborhood: "Dorchester", intensity: 3 },
    { row: 4, col: 6, neighborhood: "Dorchester", intensity: 2 },
    { row: 4, col: 7, neighborhood: "Dorchester", intensity: 4 },
    // Row 5
    { row: 5, col: 2, neighborhood: "Mattapan", intensity: 3 },
    { row: 5, col: 3, neighborhood: "Mattapan", intensity: 2 },
    { row: 5, col: 4, neighborhood: "Mattapan", intensity: 3 },
    { row: 5, col: 5, neighborhood: "Mattapan", intensity: 2 },
    { row: 5, col: 6, neighborhood: "Mattapan", intensity: 4 },
    // Row 6
    { row: 6, col: 3, neighborhood: "Mattapan", intensity: 3 },
    { row: 6, col: 4, neighborhood: "Mattapan", intensity: 2 },
    { row: 6, col: 5, neighborhood: "Mattapan", intensity: 4 },
];

// BHG palette ramps only (zero blue).
const NEED_COLORS = ["#F9D2DA", "#EA8B9F", "#DC5B77", "#BE3458", "#931D40"];
const REACH_COLORS = ["#E0F7F4", "#B2E4DF", "#7DCAC3", "#3D9E96", "#1A6E68"];
const GAP_COLORS = ["#FFF3D1", "#FDE19D", "#F5CB6A", "#DF7E7A", "#B83B57"];

/** Spread values over the ramp: lowest -> 0, highest -> 4 (all equal -> 2). */
function bucket(value: number, all: number[]): number {
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    if (hi === lo) return 2;
    return Math.round(((value - lo) / (hi - lo)) * 4);
}

/** Rank among the neighborhoods with a value, 0 (lowest) to 1 (highest). */
function percentile(value: number, all: number[]): number {
    if (all.length < 2) return 0.5;
    return all.filter((v) => v < value).length / (all.length - 1);
}

/**
 * #129: per-neighborhood values for each layer from the server payload.
 * Need = the area's community baseline for that year; Reach = BHG families /
 * students (cumulative through the selected year), never a suppressed count;
 * Gap = need percentile minus reach percentile across the focus neighborhoods.
 * A suppressed reach never feeds Gap.
 */
function layerValues(data: MapNeighborhoodDatum[], mode: MapMode) {
    const need = new Map(
        data.flatMap((d) => (d.baseline != null ? [[d.place, d.baseline]] : []))
    );
    const reach = new Map(
        data.flatMap((d) =>
            d.network != null && !d.suppressed ? [[d.place, d.network]] : []
        )
    );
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

const NO_DATA_COLOR = "#EBEBEB";

function rampForMode(mode: MapMode): string[] {
    if (mode === "reach") return REACH_COLORS;
    if (mode === "gap") return GAP_COLORS;
    return NEED_COLORS;
}

/**
 * Placeholder map panel implementing the shared `ImpactMapSlotProps` contract
 * for #128. Swapping in #128's real map component requires no layout changes.
 */
export default function MapSlotPlaceholder({
    area,
    place,
    year,
    data,
    onSelectPlace,
    initialMode = "need",
}: ImpactMapSlotProps & { initialMode?: MapMode }) {
    const [mode, setMode] = useState<MapMode>(initialMode);
    const areaConfig = getAreaConfig(area);
    const ramp = rampForMode(mode);
    const hasSample = data.some((d) => d.sample);
    const values = layerValues(data, mode);
    const allValues = [...values.values()];
    const byPlace = new Map(data.map((d) => [d.place, d]));
    const tileColor = (hood: string) => {
        const v = values.get(hood);
        return v == null ? NO_DATA_COLOR : ramp[bucket(v, allValues)];
    };
    const hoverLine = (hood: string) => {
        const d = byPlace.get(hood);
        const need = d?.baseline != null ? `Need ${Math.round(d.baseline)}%` : "Need: no data";
        const reach = d?.suppressed
            ? "Reach: under 10"
            : d?.network != null
              ? `Reach ${d.network.toLocaleString("en-US")}`
              : "Reach: no data";
        const g = layerValues(data, "gap").get(hood);
        const gap =
            g == null ? "Gap: n/a" : `Gap ${g > 0.25 ? "high" : g < -0.25 ? "low" : "medium"}`;
        return `${need} · ${reach} · ${gap}`;
    };
    const needLabel = data.find((d) => d.needLabel)?.needLabel;
    const reachLabel = data.find((d) => d.reachLabel)?.reachLabel;

    const handleNeighborhoodClick = (neighborhood: PlaceFilter) => {
        if (!onSelectPlace) return;
        onSelectPlace(place === neighborhood ? "all" : neighborhood);
    };

    return (
        <section
            aria-label="Where need is highest"
            className="flex flex-col rounded-2xl border border-black/5 bg-white p-4 shadow-xs"
        >
            <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                    Where need is highest
                </h2>
                {hasSample && (
                    <span className="shrink-0 text-[10px] font-medium text-neutral-500">
                        ◊ sample
                    </span>
                )}
            </div>

            <div
                role="tablist"
                aria-label="Map layer"
                className="mt-3 grid grid-cols-3 rounded-xl bg-bhg-canvas p-1"
            >
                {MODE_LABELS.map((item) => {
                    const active = mode === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setMode(item.id)}
                            className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                                active
                                    ? "bg-white text-bhg-ink shadow-xs"
                                    : "text-neutral-500 hover:text-bhg-ink"
                            }`}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>

            {data.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black/10 bg-bhg-canvas/60 px-4 py-10 text-center">
                    <p className="text-xs font-semibold text-bhg-ink">
                        Map data not yet published
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-500">
                        Tract-level map data for {areaConfig.name} will appear
                        here once live sources are connected.
                    </p>
                </div>
            ) : (
                <>
                    <div className="relative mt-4 flex flex-1 items-center justify-center">
                        <div className="relative mx-auto w-full max-w-[270px]">
                            <div
                                className="grid grid-cols-10 gap-1"
                                role="img"
                                aria-label={`Schematic tract map of Roxbury, Dorchester, and Mattapan showing ${mode} index`}
                            >
                                {Array.from({ length: 7 * 10 }, (_, idx) => {
                                    const row = Math.floor(idx / 10);
                                    const col = idx % 10;
                                    const tile = SCHEMATIC_TILES.find(
                                        (t) => t.row === row && t.col === col
                                    );
                                    if (!tile) {
                                        return (
                                            <div
                                                key={`${row}-${col}`}
                                                aria-hidden
                                                className="aspect-square"
                                            />
                                        );
                                    }

                                    const isDimmed =
                                        place !== "all" &&
                                        place !== "Massachusetts" &&
                                        tile.neighborhood !== place;

                                    return (
                                        <button
                                            key={`${row}-${col}`}
                                            type="button"
                                            title={`${tile.neighborhood}${tile.isTract817 ? " · Census Tract 817" : ""} · ${hoverLine(tile.neighborhood)}`}
                                            onClick={() =>
                                                handleNeighborhoodClick(
                                                    tile.neighborhood
                                                )
                                            }
                                            className={`aspect-square cursor-pointer rounded-[4px] transition hover:brightness-95 ${
                                                tile.isTract817
                                                    ? "ring-2 ring-bhg-ink ring-offset-1"
                                                    : ""
                                            } ${isDimmed ? "opacity-25" : "opacity-100"}`}
                                            style={{
                                                backgroundColor: tileColor(
                                                    tile.neighborhood
                                                ),
                                                // Hollow tile: reach under 10 families (#128 privacy).
                                                boxShadow:
                                                    mode !== "need" &&
                                                    byPlace.get(tile.neighborhood)
                                                        ?.suppressed
                                                        ? "inset 0 0 0 2px #86203A"
                                                        : undefined,
                                            }}
                                        />
                                    );
                                })}
                            </div>

                            {/* Neighborhood labels overlaid like PDF pages 1 & 2 */}
                            <span className="pointer-events-none absolute top-[28%] left-[2%] rounded bg-white/80 px-1 text-[10px] font-bold text-bhg-ink">
                                Roxbury
                            </span>
                            <span className="pointer-events-none absolute top-[22%] right-[6%] rounded bg-white/80 px-1 text-[10px] font-bold text-bhg-ink">
                                Dorchester
                            </span>
                            <span className="pointer-events-none absolute bottom-[22%] left-[28%] rounded bg-white/80 px-1 text-[10px] font-bold text-bhg-ink">
                                Mattapan
                            </span>
                        </div>
                    </div>

                    <div className="mt-4">
                        <div className="flex items-center gap-2 text-[10px] font-medium text-neutral-500">
                            <span>Lower</span>
                            <span
                                aria-hidden
                                className="h-2 flex-1 rounded-full"
                                style={{
                                    background: `linear-gradient(to right, ${ramp.join(", ")})`,
                                }}
                            />
                            <span>Higher</span>
                        </div>
                        <p className="mt-2 text-[10px] leading-relaxed text-neutral-500">
                            Outlined tile is Census Tract 817. Schematic, not to
                            scale.
                            {mode === "need" && needLabel ? ` Need: ${needLabel}.` : ""}
                            {mode !== "need" && reachLabel
                                ? ` Reach: ${reachLabel}${reachLabel.includes("through") ? "" : `, ${year}`}.`
                                : ""}
                            {mode === "gap"
                                ? " Gap = need percentile minus reach percentile across the three neighborhoods."
                                : ""}
                            {allValues.length === 0 ? " No data for this layer yet." : ""}
                        </p>
                    </div>
                </>
            )}
        </section>
    );
}
