// Client-safe formatting and display helpers for the /impact Village Promise dashboard.

import type {
    ImpactMetric,
    LifeStage,
    MetricUnit,
    MetricValue,
} from "./metrics";
import { english, type Translate } from "./i18n/translate";
import type { Area, PlaceFilter } from "./query";

export const LIFE_STAGE_ORDER: readonly LifeStage[] = [
    "early",
    "k12",
    "pathways",
];

export const LIFE_STAGE_LABELS: Record<LifeStage, string> = {
    early: "Early childhood",
    k12: "K-12 academic",
    pathways: "Pathways",
};

export const PLACE_LABELS: Record<
    PlaceFilter,
    { desktop: string; mobile: string }
> = {
    all: { desktop: "All neighborhoods", mobile: "All" },
    Roxbury: { desktop: "Roxbury", mobile: "Roxbury" },
    Dorchester: { desktop: "Dorchester", mobile: "Dorchester" },
    Mattapan: { desktop: "Mattapan", mobile: "Mattapan" },
    Massachusetts: { desktop: "Massachusetts", mobile: "MA" },
};

export const AREA_SHORT_LABELS: Record<Area, string> = {
    learning: "Learning",
    housing: "Housing",
    economic: "Economic",
    health: "Health",
    workforce: "Workforce",
    belonging: "Belonging",
};

/**
 * Format a numeric metric value according to its unit and optional scaleMax.
 * Returns "—" when null, undefined, or non-finite.
 */
export function formatMetricNumber(
    value: number | null | undefined,
    unit: MetricUnit,
    scaleMax?: number
): string {
    if (value == null || !Number.isFinite(value)) return "—";

    switch (unit) {
        case "%":
            // Small rates keep one decimal (4.4% unemployment, not 4%).
            return Math.abs(value) < 10 && !Number.isInteger(value)
                ? `${value.toFixed(1)}%`
                : `${Math.round(value)}%`;
        case "count":
            return Math.round(value).toLocaleString("en-US");
        case "days":
            return Number(value.toFixed(1)).toString(); // 9.96 -> "10", 9.4 -> "9.4"
        case "index": {
            const formatted = Number.isInteger(value)
                ? String(value)
                : Number(value.toFixed(2)).toString();
            return scaleMax != null ? `${formatted}/${scaleMax}` : formatted;
        }
    }
}

/** Extract the headline numeric value for a KPI card based on its layer. */
export function primaryKpiValue(
    metric: ImpactMetric,
    value: MetricValue | undefined
): number | null {
    if (!value) return null;
    if (metric.layer === "baseline") {
        return value.baseline ?? value.network ?? null;
    }
    return value.network ?? value.baseline ?? null;
}

/**
 * "What year is this and what does it include?" (Nicole): the value's source
 * year, what it covers, and the ACS 5-year range. Null for sample values.
 */
export function valueContext(
    value: MetricValue | undefined,
    t: Translate = english
): string | null {
    if (!value || value.sample) return null;
    const parts = [value.asOfLabel, value.geography].filter(
        (p): p is string => Boolean(p)
    );
    if (value.range) parts.push("5-year estimate, not compared year over year");
    return parts.length ? parts.map((p) => t(p)).join(" · ") : null;
}

export type KpiDisplay = {
    /** Source year and coverage line (#129), e.g. "MCAS 2026 · Boston Public Schools (district)". */
    context: string | null;
    text: string;
    isEmpty: boolean;
    isSample: boolean;
    caption: string;
    needsDefinition: boolean;
    suppressed: boolean;
};

/** Resolve everything a KPI card needs to render cleanly, including empty states. */
export function resolveKpiDisplay(
    metric: ImpactMetric,
    value: MetricValue | undefined,
    t: Translate = english
): KpiDisplay {
    const num = primaryKpiValue(metric, value);
    const suppressed = value?.unavailableReason === "suppressed";
    const needsDefinition =
        metric.status === "needsDefinition" ||
        value?.unavailableReason === "needsDefinition";

    if (num == null) {
        const caption = suppressed
            ? "Hidden for privacy (small group)"
            : (metric.emptyHint ?? metric.caption);
        return {
            context: suppressed ? null : valueContext(value, t),
            text: "—",
            isEmpty: true,
            isSample: false,
            caption: t(caption),
            needsDefinition,
            suppressed,
        };
    }

    return {
        context: valueContext(value, t),
        text: formatMetricNumber(num, metric.unit, metric.scaleMax),
        isEmpty: false,
        isSample: Boolean(value?.sample),
        caption: t(metric.caption),
        needsDefinition,
        suppressed: false,
    };
}
