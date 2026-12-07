"use client";

import { useState } from "react";
import MapZoom from "./MapZoom";
import {
    FOCUS,
    GAP_DESCRIPTION,
    MAP_AREAS,
    type HeatArea,
    type MapFilters,
} from "@/lib/impact/heatMapShared";
import { MAP_GEOMETRY, tract817 } from "@/lib/impact/mapGeometry";
import { IMPACT, LAYERS, type Layer } from "@/lib/impact/mapShared";

const landmarks = [
    "Boston",
    "Worcester",
    "Springfield",
    "Pittsfield",
    "Barnstable",
];

export default function ImpactMap({
    filters,
    areas,
    needEnabled,
    sample,
    minGroupSize,
}: {
    filters: MapFilters;
    areas: HeatArea[];
    needEnabled: boolean;
    sample: boolean;
    minGroupSize: number;
}) {
    const [layer, setLayer] = useState<Layer>(needEnabled ? "need" : "reach");
    const [active, setActive] = useState<string | null>(null);
    const view = filters.place === "Massachusetts" ? "state" : "boston";
    const { w, h, shapes } = MAP_GEOMETRY[view];
    const selected = shapes.find((s) => s.name === filters.place);
    let viewBox = [0, 0, w, h];
    if (selected?.bounds) {
        const [x, y, right, bottom] = selected.bounds;
        const width = Math.max(right - x, ((bottom - y) * w) / h) * 1.45;
        const height = (width * h) / w;
        viewBox = [
            (x + right - width) / 2,
            (y + bottom - height) / 2,
            width,
            height,
        ];
    }
    const scale = viewBox[2] / w;
    const metric = MAP_AREAS[filters.area];
    const byPlace = new Map(areas.map((a) => [a.place, a]));
    const maxReach = Math.max(1, ...areas.map((a) => a.reach ?? 0));
    const card = active ? byPlace.get(active) : null;
    function details(a: HeatArea) {
        const unit = metric.reach;
        const lines = [];
        if (needEnabled)
            lines.push(
                "Need · " +
                    (a.need === null
                        ? "Unavailable"
                        : a.need + (filters.area === "belonging" ? "" : "%")) +
                    (sample ? " · Sample" : "")
            );
        lines.push(
            "Reach · " +
                (a.small
                    ? `Under ${minGroupSize} ${a.small}`
                    : a.reach === null
                      ? "Unavailable"
                      : a.reach + " " + unit)
        );
        if (needEnabled)
            lines.push(
                "Gap · " +
                    (a.gap === null
                        ? "Unavailable"
                        : a.gap + " percentile points") +
                    (sample ? " · Sample" : "")
            );
        return lines;
    }
    return (
        <section
            className="relative min-w-0 rounded-xl bg-white p-3 text-bhg-gray-300 shadow-sm sm:p-5"
            aria-label="Where need is highest"
        >
            <h2 className="text-lg font-semibold">Where need is highest</h2>
            <div className="my-2 flex flex-wrap items-center gap-2">
                <div
                    role="group"
                    aria-label="Map layers"
                    className="inline-flex rounded-full bg-bhg-gray-100 p-1"
                >
                    {(needEnabled ? LAYERS : (["reach"] as const)).map((l) => (
                        <button
                            key={l}
                            type="button"
                            aria-pressed={layer === l}
                            onClick={() => setLayer(l)}
                            className={
                                "rounded-full px-3 py-2 text-sm font-semibold capitalize " +
                                (layer === l ? "bg-[#86203A] text-white" : "")
                            }
                        >
                            {l}
                        </button>
                    ))}
                </div>
                {sample && layer !== "reach" && (
                    <span className="rounded bg-bhg-yellow-100 px-2 py-1 text-xs font-semibold">
                        Sample
                    </span>
                )}
            </div>
            <p className="mb-2 text-sm">
                {layer === "need"
                    ? metric.need + " · " + filters.year
                    : layer === "gap"
                      ? "Community need relative to BHG reach"
                      : metric.reach
                        ? (metric.reach === "students"
                              ? "Students in BHG families"
                              : "BHG families") +
                          " recorded in Salesforce through " +
                          filters.year
                        : "Reach data is unavailable for this impact area."}
            </p>
            <div className="relative bg-[#faf8f7]">
                <MapZoom key={filters.place} aspect={w + " / " + h}>
                    <svg
                        viewBox={viewBox.join(" ")}
                        className="block h-auto w-full"
                        role="group"
                        aria-label={
                            view === "state"
                                ? "Massachusetts towns"
                                : "Boston neighborhoods"
                        }
                    >
                        {shapes.map((s) => {
                            const a = byPlace.get(s.name)!;
                            const v = a[layer];
                            const normalized =
                                v === null
                                    ? null
                                    : layer === "gap"
                                      ? (v + 100) / 2
                                      : layer === "reach"
                                        ? (100 * v) / maxReach
                                        : v;
                            const fill =
                                normalized === null ||
                                (layer === "reach" && v === 0)
                                    ? "#eeeae8"
                                    : IMPACT.colors[
                                          Math.min(
                                              4,
                                              Math.floor(normalized / 20)
                                          )
                                      ];
                            const focus =
                                view === "boston" && FOCUS.includes(s.name);
                            return (
                                <path
                                    key={s.id}
                                    d={s.d}
                                    fill={fill}
                                    fillOpacity={
                                        view === "boston" && !focus ? 0.45 : 1
                                    }
                                    stroke={focus ? "#663041" : "#aaa19e"}
                                    strokeWidth={
                                        s === selected || active === s.name
                                            ? 2.5
                                            : focus
                                              ? 1.3
                                              : 0.55
                                    }
                                    vectorEffect="non-scaling-stroke"
                                    role="button"
                                    tabIndex={0}
                                    aria-label={[s.name, ...details(a)].join(
                                        ". "
                                    )}
                                    onPointerEnter={(e) => {
                                        if (e.pointerType !== "touch")
                                            setActive(s.name);
                                    }}
                                    onFocus={() => setActive(s.name)}
                                    onBlur={() => setActive(null)}
                                    onClick={() => setActive(s.name)}
                                    onKeyDown={(e) => {
                                        if (
                                            e.key === "Enter" ||
                                            e.key === " "
                                        ) {
                                            e.preventDefault();
                                            setActive(s.name);
                                        }
                                        if (e.key === "Escape") setActive(null);
                                    }}
                                />
                            );
                        })}
                        {view === "boston" && (
                            <g fill="none" pointerEvents="none">
                                <path
                                    d={tract817}
                                    stroke="white"
                                    strokeWidth={4}
                                    vectorEffect="non-scaling-stroke"
                                />
                                <path
                                    d={tract817}
                                    stroke="#30212a"
                                    strokeWidth={2}
                                    vectorEffect="non-scaling-stroke"
                                >
                                    <title>Census Tract 817</title>
                                </path>
                            </g>
                        )}
                        <g pointerEvents="none">
                            {shapes.map((s) => {
                                const [x, y] = s.centroid;
                                const ring =
                                    layer !== "need" &&
                                    byPlace.get(s.name)?.small;
                                const label = (
                                    view === "boston" ? FOCUS : landmarks
                                ).includes(s.name);
                                return (
                                    <g key={s.id}>
                                        {ring && (
                                            <circle
                                                cx={x}
                                                cy={y}
                                                r={4 * scale}
                                                fill="white"
                                                stroke="#86203A"
                                                strokeWidth={1.7}
                                                vectorEffect="non-scaling-stroke"
                                            />
                                        )}
                                        {label && (
                                            <text
                                                x={x}
                                                y={
                                                    y +
                                                    (ring ||
                                                    s.name === "Roxbury"
                                                        ? 19 * scale
                                                        : 0)
                                                }
                                                textAnchor="middle"
                                                fontSize={
                                                    (view === "boston"
                                                        ? 18
                                                        : 11) * scale
                                                }
                                                fontWeight="650"
                                                fill="#31272a"
                                                stroke="white"
                                                strokeWidth={3 * scale}
                                                paintOrder="stroke"
                                            >
                                                {s.name}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </g>
                    </svg>
                </MapZoom>
                {card && (
                    <div className="bottom-2 left-2 max-w-64 rounded-lg bg-white p-3 text-xs shadow-md sm:absolute">
                        <button
                            type="button"
                            aria-label="Close map details"
                            onClick={() => setActive(null)}
                            className="float-right px-2"
                        >
                            ×
                        </button>
                        <strong>{card.place}</strong>
                        {details(card).map((line) => (
                            <p key={line}>{line}</p>
                        ))}
                        {needEnabled && (
                            <p className="mt-1">{GAP_DESCRIPTION}</p>
                        )}
                    </div>
                )}
            </div>
            <div className="my-3 flex items-center gap-2 text-xs">
                <span>Lower</span>
                <span
                    aria-hidden
                    className="h-2 w-32 rounded-full"
                    style={{
                        background:
                            "linear-gradient(to right, " +
                            IMPACT.colors.join(",") +
                            ")",
                    }}
                />
                <span>Higher</span>
            </div>
            {view === "boston" && (
                <p className="text-xs">
                    Outlined area is Census Tract 817, the core focus area.
                </p>
            )}
        </section>
    );
}
