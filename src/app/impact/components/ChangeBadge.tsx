"use client";

import { formatChange } from "@/lib/impact/change";
import type { MetricValue } from "@/lib/impact/metrics";

import { useT } from "./LanguageProvider";

/**
 * Year-over-year change next to a headline value (#129), e.g. "▲ 5 pts vs 2025".
 * Colored by whether the change is good for families, not by its direction.
 * Renders nothing when change.ts withheld the comparison.
 */
export default function ChangeBadge({ value }: { value: MetricValue | undefined }) {
    const t = useT();
    if (!value || value.change == null || !value.changeUnit) return null;
    const tone =
        value.changeGood === true
            ? "text-bhg-teal-dark"
            : value.changeGood === false
              ? "text-bhg-error"
              : "text-neutral-500";
    const kind =
        value.changeUnit === "pts"
            ? t("Change in percentage points")
            : t("Percent change");
    const verdict =
        value.changeGood === true
            ? t("improving")
            : value.changeGood === false
              ? t("worsening")
              : value.change === 0
                ? t("no change")
                : t("changed"); // goodDirection "none": no judgment
    return (
        <span
            className={`inline-flex items-baseline gap-1 text-[11px] font-bold tabular-nums ${tone}`}
            title={`${kind} ${t(value.changePeriod ?? "since the previous year")} (${verdict})`}
        >
            {t(formatChange({ change: value.change, changeUnit: value.changeUnit }))}
            {value.changePeriod && (
                <span className="font-medium text-neutral-500">
                    {t(value.changePeriod)}
                </span>
            )}
            <span className="sr-only">
                {`${kind}, ${verdict}`}
            </span>
        </span>
    );
}
