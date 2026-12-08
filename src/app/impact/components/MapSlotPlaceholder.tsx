"use client";

import { useState } from "react";

import {
    getAreaConfig,
    type ImpactMapSlotProps,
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
    data,
    onSelectPlace,
    initialMode = "need",
}: ImpactMapSlotProps & { initialMode?: MapMode }) {
    const [mode, setMode] = useState<MapMode>(initialMode);
    const areaConfig = getAreaConfig(area);
    const ramp = rampForMode(mode);
    const hasSample = data.some((d) => d.sample);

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
                <div>
                    <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                        Where need is highest
                    </h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                        {areaConfig.name} · index by tract
                    </p>
                </div>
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
                                            title={`${tile.neighborhood}${tile.isTract817 ? " · Census Tract 817" : ""}`}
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
                                                backgroundColor:
                                                    ramp[tile.intensity],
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
                            Outlined tile is Census Tract 817, the core focus
                            area. Schematic tiles, not to scale.
                        </p>
                    </div>
                </>
            )}
        </section>
    );
}
