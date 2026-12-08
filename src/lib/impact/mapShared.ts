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
export const SIDE_COLOR = { impact: IMPACT.colors[3], need: IMPACT.colors[4] };

// Shares arrive as whole numbers and are only published for groups that clear
// the privacy threshold, so a 0 here means "under half a percent", not none.
export const formatPct = (pct: number) =>
    pct < 1 ? "<1%" : `${Math.round(pct)}%`;

export const LAYERS = ["need", "reach", "gap"] as const;
export type Layer = (typeof LAYERS)[number];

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
