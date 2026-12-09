"use client";

import { formatMetricNumber, valueContext } from "@/lib/impact/format";
import type {
    AreaConfig,
    ImpactMetric,
    MetricValue,
} from "@/lib/impact/metrics";
import type { BreakdownItem } from "@/lib/impact/networkData";
import { SOURCE_KIND_LABELS } from "@/lib/impact/sources";

import ChangeBadge from "./ChangeBadge";

type DetailMetricsProps = {
    areaConfig: AreaConfig;
    metrics: ImpactMetric[];
    values: Record<string, MetricValue>;
    breakdowns?: Record<string, BreakdownItem[]>;
};

function emptyText(metric: ImpactMetric, value: MetricValue | undefined) {
    if (metric.status === "needsDefinition") return null;
    if (value?.unavailableReason === "suppressed")
        return "Hidden for privacy (small group)";
    return metric.emptyHint ?? "Not published yet";
}

function DetailRow({
    metric,
    value,
    breakdown,
}: {
    metric: ImpactMetric;
    value: MetricValue | undefined;
    breakdown?: BreakdownItem[];
}) {
    const num = value ? (value.network ?? value.baseline ?? null) : null;
    const context = valueContext(value);
    const needsDefinition =
        metric.status === "needsDefinition" ||
        value?.unavailableReason === "needsDefinition";

    return (
        <div className="flex flex-col gap-1 py-2">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight text-bhg-ink">
                        {metric.label}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-snug text-neutral-500">
                        {metric.caption} · {SOURCE_KIND_LABELS[metric.source.kind]}
                    </p>
                </div>
                {!breakdown?.length && (
                    <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                        <span className="text-sm font-extrabold tabular-nums text-bhg-ink">
                            {formatMetricNumber(num, metric.unit, metric.scaleMax)}
                            {value?.sample && num != null ? " ◊" : ""}
                        </span>
                        <ChangeBadge value={value} />
                    </div>
                )}
            </div>
            {breakdown?.length ? (
                <ul className="mt-1 flex flex-col gap-1">
                    {breakdown.map((item) => (
                        <li
                            key={item.label}
                            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_2.5rem] items-center gap-2 text-[11px]"
                        >
                            <span className="truncate text-bhg-ink">{item.label}</span>
                            <span className="h-2 overflow-hidden rounded-full bg-bhg-canvas">
                                <span
                                    className="block h-full rounded-full bg-bhg-teal"
                                    style={{ width: `${item.pct}%` }}
                                />
                            </span>
                            <span className="text-right font-bold tabular-nums text-bhg-teal-dark">
                                {item.pct}%
                            </span>
                        </li>
                    ))}
                </ul>
            ) : null}
            {needsDefinition ? (
                <span className="inline-block w-fit rounded-full bg-bhg-yellow-200 px-2.5 py-0.5 text-[10px] font-bold text-bhg-ink">
                    Needs definition
                </span>
            ) : num == null && !breakdown?.length ? (
                <p className="text-[10px] text-neutral-500">
                    {emptyText(metric, value)}
                </p>
            ) : null}
            {context && (
                <p className="text-[10px] text-neutral-500">{context}</p>
            )}
        </div>
    );
}

/**
 * Extra measures for the selected area (#129): BHG's own Salesforce housing
 * metrics, the other public baselines from BHG's tables, and HG survey
 * measures that still need definition.
 */
export default function DetailMetrics({
    areaConfig,
    metrics,
    values,
    breakdowns,
}: DetailMetricsProps) {
    if (metrics.length === 0) return null;
    return (
        <section
            aria-label={`More ${areaConfig.name} measures`}
            className="rounded-2xl border border-black/5 bg-white p-4 shadow-xs"
        >
            <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                More {areaConfig.name} measures
            </h2>
            <div className="mt-2 grid grid-cols-1 gap-x-6 divide-y divide-black/5 md:grid-cols-2 md:divide-y-0">
                {metrics.map((metric) => (
                    <DetailRow
                        key={metric.id}
                        metric={metric}
                        value={values[metric.id]}
                        breakdown={breakdowns?.[metric.id]}
                    />
                ))}
            </div>
        </section>
    );
}
