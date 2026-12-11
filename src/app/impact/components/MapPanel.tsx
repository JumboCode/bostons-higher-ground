"use client";

import { useState } from "react";

import ImpactMap, { mapViewBox } from "@/components/ImpactMap";
import MapZoom from "@/components/MapZoom";
import {
    HEAT_RAMP,
    hoverSummary,
    layerValues,
    MAP_MODES,
    NO_DATA_FILL,
    type MapMode,
} from "@/lib/impact/mapLayers";
import {
    getAreaConfig,
    type ImpactMapSlotProps,
} from "@/lib/impact/metrics";
import type { PlaceFilter } from "@/lib/impact/query";

/**
 * The /impact map panel: Alex's geographic heat map (ImpactMap) in Higher
 * Ground's colors, behind the shared `ImpactMapSlotProps` contract from #128.
 * Boston-first: the three focus neighborhoods, zoomed in (or one selected
 * neighborhood); "Massachusetts" switches to the statewide town map. The data
 * already follows the area / place / year filters (server payload).
 */
export default function MapPanel({
    area,
    place,
    year,
    data,
    onSelectPlace,
    initialMode = "need",
}: ImpactMapSlotProps & { initialMode?: MapMode }) {
    const [mode, setMode] = useState<MapMode>(initialMode);
    const [hovered, setHovered] = useState<string | null>(null);
    const areaConfig = getAreaConfig(area);
    const view = place === "Massachusetts" ? "state" : "boston";
    const hasSample = data.some((d) => d.sample);
    const values = layerValues(data, mode);
    const needLabel = data.find((d) => d.needLabel)?.needLabel;
    const reachLabel = data.find((d) => d.reachLabel)?.reachLabel;
    const vb = mapViewBox(view, place);
    const shown = hovered ?? (place !== "all" && place !== "Massachusetts" ? place : null);
    const hasSuppressed = data.some((d) => d.suppressed);
    // Learning reach counts students; every other area counts families.
    const unit = areaConfig.id === "learning" ? "students" : "families";
    const heading =
        mode === "need"
            ? "Where need is highest"
            : mode === "reach"
              ? `Where BHG reaches ${unit}`
              : "Where need outpaces reach";

    const handleSelect = (name: string) => {
        if (!onSelectPlace) return;
        if (view === "state") return onSelectPlace("all"); // Boston drills back in
        onSelectPlace(place === name ? "all" : (name as PlaceFilter));
    };

    return (
        <section
            aria-label={heading}
            className="flex flex-col rounded-2xl border border-black/5 bg-white p-4 shadow-xs"
        >
            <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                    {heading}
                </h2>
                {hasSample && (
                    <span className="shrink-0 text-[10px] font-medium text-neutral-500">
                        ◊ sample
                    </span>
                )}
            </div>

            <div
                role="group"
                aria-label="Map layer"
                className="mt-3 grid grid-cols-3 rounded-xl bg-bhg-canvas p-1"
            >
                {MAP_MODES.map((item) => {
                    const active = mode === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={active}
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

            {data.length === 0 && view === "state" ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black/10 bg-bhg-canvas/60 px-4 py-10 text-center">
                    <p className="text-xs font-semibold text-bhg-ink">
                        Map data not yet published
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-500">
                        Town-level data for {areaConfig.name} will appear here
                        once live sources are connected.
                    </p>
                </div>
            ) : (
                <>
                    <div className="mt-4 overflow-hidden rounded-xl border border-black/5">
                        <MapZoom
                            key={`${view}-${place}`}
                            aspect={`${Math.round(vb.w)} / ${Math.round(vb.h)}`}
                        >
                            <ImpactMap
                                view={view}
                                data={data}
                                mode={mode}
                                selected={place}
                                active={hovered}
                                onSelectPlace={handleSelect}
                                onActivePlace={setHovered}
                                ariaLabel={
                                    view === "state"
                                        ? `Map of Massachusetts towns, ${mode} layer`
                                        : `Map of Boston neighborhoods, ${mode} layer`
                                }
                            />
                        </MapZoom>
                    </div>

                    <p
                        aria-live="polite"
                        className="mt-2 min-h-8 text-[11px] font-medium text-bhg-ink"
                    >
                        {shown
                            ? hoverSummary(data, shown)
                            : view === "boston"
                              ? "Tap Roxbury, Dorchester or Mattapan to filter."
                              : "Tap Boston to see its neighborhoods."}
                    </p>

                    <div className="mt-2">
                        <div className="flex items-center gap-2 text-[10px] font-medium text-neutral-500">
                            <span>Lower</span>
                            <span
                                aria-hidden
                                className="h-2 flex-1 rounded-full"
                                style={{
                                    background: `linear-gradient(to right, ${HEAT_RAMP.join(", ")})`,
                                }}
                            />
                            <span>Higher</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-500">
                            <span className="inline-flex items-center gap-1">
                                <span
                                    aria-hidden
                                    className="inline-block size-2.5 rounded-sm"
                                    style={{ background: NO_DATA_FILL }}
                                />
                                No data
                            </span>
                            {hasSuppressed && mode !== "need" && (
                                <span className="inline-flex items-center gap-1">
                                    <span
                                        aria-hidden
                                        className="inline-block size-2.5 rounded-full border-2 bg-white"
                                        style={{ borderColor: HEAT_RAMP[4] }}
                                    />
                                    Fewer than 10 {unit} (not shown)
                                </span>
                            )}
                            {view === "boston" && (
                                <span className="inline-flex items-center gap-1">
                                    <span
                                        aria-hidden
                                        className="inline-block w-3 border-t-2 border-dashed border-bhg-ink"
                                    />
                                    Census Tract 817
                                </span>
                            )}
                        </div>
                        <p className="mt-2 text-[10px] leading-relaxed text-neutral-500">
                            {mode === "need" && needLabel ? `Need: ${needLabel}. ` : ""}
                            {mode === "need" && view === "state"
                                ? "Town-level need isn't published yet. "
                                : ""}
                            {mode !== "need" && reachLabel
                                ? `Reach: ${reachLabel}${reachLabel.includes("through") ? "" : `, ${year}`}. `
                                : ""}
                            {mode !== "need" && view === "state"
                                ? `Towns with fewer than 10 ${unit} aren't shown, for privacy. `
                                : ""}
                            {mode === "gap"
                                ? "Gap = need percentile minus reach percentile across the places shown. "
                                : ""}
                            {values.size === 0 ? "No data for this layer yet." : ""}
                        </p>
                    </div>
                </>
            )}
        </section>
    );
}
