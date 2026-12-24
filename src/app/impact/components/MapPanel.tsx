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

import { useT } from "./LanguageProvider";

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
    const t = useT();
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
            ? t("Where need is highest")
            : mode === "reach"
              ? unit === "students"
                  ? t("Where BHG reaches students")
                  : t("Where BHG reaches families")
              : t("Where need outpaces reach");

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
                        ◊ {t("sample")}
                    </span>
                )}
            </div>

            <div
                role="group"
                aria-label={t("Map layer")}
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
                            {t(item.label)}
                        </button>
                    );
                })}
            </div>

            {data.length === 0 && view === "state" ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black/10 bg-bhg-canvas/60 px-4 py-10 text-center">
                    <p className="text-xs font-semibold text-bhg-ink">
                        {t("Map data not yet published")}
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-500">
                        {t(
                            "Town-level data for {area} will appear here once live sources are connected.",
                            { area: t(areaConfig.name) }
                        )}
                    </p>
                </div>
            ) : (
                <>
                    <div className="mt-4 overflow-hidden rounded-xl border border-black/5">
                        <MapZoom
                            key={`${view}-${place}`}
                            zoomInLabel={t("Zoom in")}
                            zoomOutLabel={t("Zoom out")}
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
                                t={t}
                                ariaLabel={
                                    view === "state"
                                        ? `${t("Map of Massachusetts towns")}: ${heading}`
                                        : `${t("Map of Boston neighborhoods")}: ${heading}`
                                }
                            />
                        </MapZoom>
                    </div>

                    <p
                        aria-live="polite"
                        className="mt-2 min-h-8 text-[11px] font-medium text-bhg-ink"
                    >
                        {shown
                            ? hoverSummary(data, shown, t)
                            : view === "boston"
                              ? t("Tap Roxbury, Dorchester or Mattapan to filter.")
                              : t("Tap Boston to see its neighborhoods.")}
                    </p>

                    <div className="mt-2">
                        <div className="flex items-center gap-2 text-[10px] font-medium text-neutral-500">
                            <span>{t("Lower")}</span>
                            <span
                                aria-hidden
                                className="h-2 flex-1 rounded-full"
                                style={{
                                    background: `linear-gradient(to right, ${HEAT_RAMP.join(", ")})`,
                                }}
                            />
                            <span>{t("Higher")}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-500">
                            <span className="inline-flex items-center gap-1">
                                <span
                                    aria-hidden
                                    className="inline-block size-2.5 rounded-sm"
                                    style={{ background: NO_DATA_FILL }}
                                />
                                {t("No data")}
                            </span>
                            {hasSuppressed && mode !== "need" && (
                                <span className="inline-flex items-center gap-1">
                                    <span
                                        aria-hidden
                                        className="inline-block size-2.5 rounded-full border-2 bg-white"
                                        style={{ borderColor: HEAT_RAMP[4] }}
                                    />
                                    {unit === "students"
                                        ? t("Fewer than 10 students (not shown)")
                                        : t("Fewer than 10 families (not shown)")}
                                </span>
                            )}
                        </div>
                        <p className="mt-2 text-[10px] leading-relaxed text-neutral-500">
                            {mode === "need" && needLabel ? `${t("Need")}: ${t(needLabel)}. ` : ""}
                            {mode === "need" && view === "state"
                                ? `${t("Town-level need isn't published yet.")} `
                                : ""}
                            {mode !== "need" && reachLabel
                                ? `${t("Reach")}: ${t(reachLabel)}${reachLabel.includes("through") ? "" : `, ${year}`}. `
                                : ""}
                            {mode !== "need" && view === "state"
                                ? `${unit === "students" ? t("Towns with fewer than 10 students aren't shown, for privacy.") : t("Towns with fewer than 10 families aren't shown, for privacy.")} `
                                : ""}
                            {mode === "gap"
                                ? `${t("Gap = need percentile minus reach percentile across the places shown.")} `
                                : ""}
                            {values.size === 0 ? t("No data for this layer yet.") : ""}
                        </p>
                    </div>
                </>
            )}
        </section>
    );
}
