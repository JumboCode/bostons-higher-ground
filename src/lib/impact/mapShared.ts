// Map types and palette shared by the server aggregation and the heat map.
// No geo/d3 imports here (and no map geometry: that's mapGeometry.ts) so it
// stays cheap to bundle on the client.
//
// One hue everywhere on /impact: Higher Ground's ramp, light pink to deep
// berry (#FBD9E0 -> #86203A). There is no blue need ramp (issue #128).

export type MapView = "state" | "boston";
/** One map area's published figures. Built on the server (aggregate.ts). */
export type MapArea = {
    place: string;
    /** Share of families as a whole-number percent, or null if not published. */
    impactPct: number | null;
    /** Fewer than MIN_GROUP_SIZE families: a small hollow ring, never a number. */
    impactSmall: boolean;
    /** Enough families, but too few elsewhere to publish a share: no fill. */
    impactHidden: boolean;
    need: number | null;
    /** Filter link, or null if the area can't be selected. */
    href: string | null;
};

/** The "All of Massachusetts" place value, in the URL and the place filter. */
export const ALL = "all";
/** The one town that drills down into neighborhoods. */
export const BOSTON = "Boston";

export const IMPACT = {
    colors: ["#FBD9E0", "#F4A9B8", "#E76C82", "#C2405D", "#86203A"],
};
/**
 * Drill-down animation for the map (state <-> Boston).
 * `leaving` is the view a click is moving away from (null if the click stays
 * in the same view). While the server works, the old map zooms out ("exit");
 * once the new view arrives it animates in ("enter"). If the new view never
 * arrives (a newer click went back, or navigation failed), the exit ends with
 * the transition, so the map can't get stuck zoomed out.
 */
export function drillPhase(
    leaving: MapView | null,
    view: MapView,
    pending: boolean
): "exit" | "enter" | null {
    if (!leaving) return null;
    if (leaving === view) return pending ? "exit" : null;
    return "enter";
}

// ---- Legacy (old ImpactExplorer / LegacyImpactMap only; not on the page) ----
// Kept so the pre-heat-map explorer compiles for the #131 rebase.

/** @legacy Old explorer's blue community-need ramp. */
export const NEED = {
    colors: ["#DAE2F4", "#ACBFE6", "#6F97D7", "#3D6FB0", "#214B7D"],
    cuts: [20, 40, 60, 80],
};
/** @legacy Identity colors for the old stats column. */
export const SIDE_COLOR = {
    impact: IMPACT.colors[3],
    need: NEED.colors[3],
} as const;
/** @legacy */
export const step = (value: number, cuts: number[]) =>
    cuts.filter((c) => value >= c).length;

// @legacy Old explorer: circle AREA proportional to the share of families.
const RADIUS_K = { state: 3, boston: 4.5 } as const;
const RADIUS_MIN = { state: 3.5, boston: 5 } as const;
/** @legacy */
export const impactRadius = (pct: number, view: "state" | "boston") =>
    Math.max(RADIUS_MIN[view], RADIUS_K[view] * Math.sqrt(pct));
/** @legacy Radius of the hollow "under MIN_GROUP_SIZE families" ring. */
export const smallRadius = (view: "state" | "boston") => RADIUS_MIN[view];

/** @legacy */
export const formatPct = (pct: number) =>
    pct < 1 ? "<1%" : `${Math.round(pct)}%`;

/** @legacy */
export const LAYERS = ["both", "impact", "need"] as const;
/** @legacy */
export type Layer = (typeof LAYERS)[number];
