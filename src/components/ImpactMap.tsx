"use client";

// Alex's geographic SVG heat map for /impact, drawn in Higher Ground's colors.
// Boston's 23 neighborhoods (or all 351 MA towns for the Massachusetts view),
// with Roxbury, Dorchester and Mattapan emphasized. Every layer (Need, Reach,
// Gap) uses the one HG ramp, light pink to deep berry (IMPACT.colors); no blue.
// Places with 1-9 BHG families are never colored or numbered: they get a
// hollow berry ring (and stay out of Gap).
//
// A client component drawing pre-projected paths (mapGeometry.ts), so the
// geometry reaches the browser once as a cached chunk; filter changes only
// send the per-place figures. Server-rendered on first load.
import { memo } from "react";

import { MAP_GEOMETRY, tract817 } from "@/lib/impact/mapGeometry";
import {
    gapLabel,
    heatFill,
    layerValues,
    NO_DATA_FILL,
    QUIET_FILL,
    type MapMode,
} from "@/lib/impact/mapLayers";
import { BOSTON, IMPACT, type MapView } from "@/lib/impact/mapShared";
import type { MapNeighborhoodDatum } from "@/lib/impact/metrics";
import { FOCUS_NEIGHBORHOODS } from "@/lib/impact/query";

const BORDER = "#8C7B7B";
const BERRY = IMPACT.colors[4];
const INK = "#1F2428";
const FOCUS = new Set<string>(FOCUS_NEIGHBORHOODS);

type Box = { x0: number; y0: number; x1: number; y1: number };

/** Bounding box of a shape's absolute "M x,y L x,y ... Z" path. */
function boxOf(d: string): Box {
    const box: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const m of d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
        const x = Number(m[1]);
        const y = Number(m[2]);
        box.x0 = Math.min(box.x0, x);
        box.y0 = Math.min(box.y0, y);
        box.x1 = Math.max(box.x1, x);
        box.y1 = Math.max(box.y1, y);
    }
    return box;
}

const BOSTON_BOXES = new Map(
    MAP_GEOMETRY.boston.shapes.map((s) => [s.name, boxOf(s.d)])
);

/**
 * ViewBox for the map. Boston view: zoom to the selected neighborhood, or to
 * the three focus neighborhoods together (Boston-first). State view: whole state.
 */
export function mapViewBox(view: MapView, selected: string) {
    const { w, h } = MAP_GEOMETRY[view];
    if (view === "state") return { x: 0, y: 0, w, h };
    const names = FOCUS.has(selected) ? [selected] : [...FOCUS_NEIGHBORHOODS];
    const boxes = names.flatMap((n) => BOSTON_BOXES.get(n) ?? []);
    if (boxes.length === 0) return { x: 0, y: 0, w, h };
    const x0 = Math.min(...boxes.map((b) => b.x0));
    const y0 = Math.min(...boxes.map((b) => b.y0));
    const x1 = Math.max(...boxes.map((b) => b.x1));
    const y1 = Math.max(...boxes.map((b) => b.y1));
    const pad = Math.max(x1 - x0, y1 - y0) * 0.12;
    const x = Math.max(0, x0 - pad);
    const y = Math.max(0, y0 - pad);
    return {
        x,
        y,
        w: Math.min(w - x, x1 - x0 + pad * 2),
        h: Math.min(h - y, y1 - y0 + pad * 2),
    };
}

export default memo(function ImpactMap({
    view,
    data,
    mode,
    selected,
    active,
    onSelectPlace,
    onActivePlace,
    ariaLabel,
}: {
    view: MapView;
    /** One datum per place with figures (focus neighborhoods, or MA towns). */
    data: MapNeighborhoodDatum[];
    mode: MapMode;
    /** Selected place filter value: a neighborhood, "all" or "Massachusetts". */
    selected: string;
    /** Place being hovered / focused. */
    active: string | null;
    onSelectPlace?: (place: string) => void;
    onActivePlace?: (place: string | null) => void;
    ariaLabel: string;
}) {
    const { w, h, font, shapes } = MAP_GEOMETRY[view];
    const vb = mapViewBox(view, selected);
    const values = layerValues(data, mode);
    const byPlace = new Map(data.map((d) => [d.place, d]));
    const gap = layerValues(data, "gap");
    const boston = view === "boston";
    const emphasized = (name: string) => (boston ? FOCUS.has(name) : name === BOSTON);
    // Marks and labels scale with the zoom so they stay readable.
    const scale = vb.w / w;
    const labelFont = font * Math.max(scale, 0.45) * (boston ? 1.15 : 1);
    const ringR = (boston ? 6 : 3.5) * Math.max(scale, 0.5);

    const fillOf = (name: string) =>
        heatFill(name, values, mode) ??
        (emphasized(name) ? NO_DATA_FILL : QUIET_FILL);
    const ringed = (name: string) =>
        mode !== "need" && byPlace.get(name)?.suppressed === true;
    const labelled = (s: { name: string; size: number }) =>
        boston
            ? FOCUS.has(s.name) || s.name === active
            : s.name === BOSTON || s.name === active;

    return (
        <svg
            viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
            className="impact-map block h-auto w-full"
            role="group"
            aria-label={ariaLabel}
        >
            <style>{`
                .impact-map use { transition: fill .2s; }
                .impact-map .hit { cursor: pointer; }
                .impact-map .hit:focus { outline: none; }
                .impact-map .hit:focus-visible use { stroke: ${INK}; stroke-width: 3px; }
            `}</style>
            <defs>
                {shapes.map((s) => (
                    <path key={s.id} id={s.id} d={s.d} vectorEffect="non-scaling-stroke" />
                ))}
            </defs>

            <rect x={0} y={0} width={w} height={h} fill="#fff" />

            {/* 1. one-ramp heat fills; places outside the focus stay pale */}
            <g>
                {shapes.map((s) => (
                    <use key={s.id} href={`#${s.id}`} fill={fillOf(s.name)} />
                ))}
            </g>

            {/* 2. borders above the fills; the focus area gets a berry outline */}
            <g fill="none" stroke={BORDER} strokeWidth={0.5}>
                {shapes.map((s) => (
                    <use key={s.id} href={`#${s.id}`} />
                ))}
            </g>
            <g fill="none" stroke={BERRY} strokeWidth={1.8}>
                {shapes
                    .filter((s) => emphasized(s.name))
                    .map((s) => (
                        <use key={s.id} href={`#${s.id}`} />
                    ))}
            </g>
            <g fill="none" stroke={INK} strokeWidth={2.5}>
                {shapes
                    .filter((s) => s.name === active || (boston && s.name === selected))
                    .map((s) => (
                        <use key={s.id} href={`#${s.id}`} />
                    ))}
            </g>

            {/* Census Tract 817 (BHG's focus tract), dashed so it doesn't read as the selection */}
            {boston && tract817 && (
                <g fill="none" pointerEvents="none">
                    <path
                        d={tract817}
                        stroke="#fff"
                        strokeWidth={4}
                        vectorEffect="non-scaling-stroke"
                    />
                    <path
                        d={tract817}
                        stroke={INK}
                        strokeWidth={2}
                        strokeDasharray="5 3"
                        vectorEffect="non-scaling-stroke"
                    >
                        <title>Census Tract 817</title>
                    </path>
                </g>
            )}

            {/* 3. hollow ring: hidden for privacy, fewer than 10 (Reach and Gap) */}
            <g pointerEvents="none">
                {shapes
                    .filter((s) => ringed(s.name))
                    .map((s) => (
                        <circle
                            key={s.id}
                            cx={s.centroid[0]}
                            cy={s.centroid[1]}
                            r={ringR}
                            fill="#fff"
                            stroke={BERRY}
                            strokeWidth={2}
                            vectorEffect="non-scaling-stroke"
                        />
                    ))}
            </g>

            {/* 4. labels with a white halo; never block clicks */}
            <g
                pointerEvents="none"
                fontSize={labelFont}
                fontWeight={700}
                textAnchor="middle"
                fill={INK}
                stroke="#fff"
                strokeWidth={3}
                paintOrder="stroke"
                strokeLinejoin="round"
            >
                {shapes.filter(labelled).map((s) => (
                    <text
                        key={s.id}
                        x={s.centroid[0]}
                        y={s.centroid[1] + (ringed(s.name) ? ringR + labelFont * 0.5 : 0)}
                        dy="0.35em"
                    >
                        {s.name}
                    </text>
                ))}
            </g>

            {/* 5. hit targets: focus neighborhoods (Boston on the state map) */}
            {shapes
                .filter((s) => emphasized(s.name))
                .map((s) => (
                    <g
                        key={s.id}
                        className="hit"
                        role="button"
                        tabIndex={0}
                        aria-label={`${s.name}: ${
                            byPlace.get(s.name)?.suppressed
                                ? "fewer than 10 families"
                                : `gap ${gapLabel(gap.get(s.name))}`
                        }`}
                        aria-pressed={s.name === selected}
                        onClick={() => onSelectPlace?.(s.name)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                onSelectPlace?.(s.name);
                            }
                        }}
                        onPointerEnter={() => onActivePlace?.(s.name)}
                        onPointerLeave={() => onActivePlace?.(null)}
                        onFocus={() => onActivePlace?.(s.name)}
                        onBlur={() => onActivePlace?.(null)}
                    >
                        <use href={`#${s.id}`} fill="transparent" />
                    </g>
                ))}
        </svg>
    );
});
