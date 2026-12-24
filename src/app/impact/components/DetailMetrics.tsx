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
import { useT } from "./LanguageProvider";

type DetailMetricsProps = {
    areaConfig: AreaConfig;
    metrics: ImpactMetric[];
    values: Record<string, MetricValue>;
    breakdowns?: Record<string, BreakdownItem[]>;
};

/** BHG's own figures are teal, public baselines pink, as in the charts above. */
const accentOf = (metric: ImpactMetric) =>
    metric.source.kind === "public"
        ? { bar: "bg-bhg-pink", text: "text-bhg-pink-dark" }
        : { bar: "bg-bhg-teal", text: "text-bhg-teal-dark" };

const numberOf = (value: MetricValue | undefined) =>
    value?.network ?? value?.baseline ?? null;

function DetailCard({
    metric,
    value,
    breakdown,
}: {
    metric: ImpactMetric;
    value: MetricValue | undefined;
    breakdown?: BreakdownItem[];
}) {
    const t = useT();
    const num = numberOf(value);
    const context = valueContext(value, t);
    const accent = accentOf(metric);

    return (
        <article
            className={`flex flex-col rounded-xl bg-bhg-canvas p-4 ${
                breakdown?.length ? "sm:col-span-2" : ""
            }`}
        >
            <h3 className="text-sm font-bold leading-tight text-bhg-ink">
                {t(metric.label)}
            </h3>
            {breakdown?.length ? (
                <ul className="mt-3 flex flex-col gap-2">
                    {breakdown.map((item) => (
                        <li
                            key={item.label}
                            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_2.5rem] items-center gap-2 text-xs"
                        >
                            <span className="text-bhg-ink">{t(item.label)}</span>
                            <span className="h-2.5 overflow-hidden rounded-full bg-white">
                                <span
                                    className={`block h-full rounded-full ${accent.bar}`}
                                    style={{ width: `${item.pct}%` }}
                                />
                            </span>
                            <span
                                className={`text-right font-bold tabular-nums ${accent.text}`}
                            >
                                {item.pct}%
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <>
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        <p
                            className={`text-3xl font-extrabold tracking-tight tabular-nums ${accent.text}`}
                        >
                            {formatMetricNumber(num, metric.unit, metric.scaleMax)}
                            {value?.sample ? " ◊" : ""}
                        </p>
                        <ChangeBadge value={value} />
                    </div>
                    {metric.unit === "%" && num != null && (
                        <div
                            aria-hidden
                            className="mt-2 h-2 overflow-hidden rounded-full bg-white"
                        >
                            <div
                                className={`h-full rounded-full ${accent.bar}`}
                                style={{
                                    width: `${Math.max(0, Math.min(100, num))}%`,
                                }}
                            />
                        </div>
                    )}
                </>
            )}
            <p className="mt-2 text-xs leading-snug text-neutral-700">
                {t(metric.caption)}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-neutral-600">
                {[
                    // "Salesforce, 2026 to date" already names the source.
                    !value?.asOfLabel?.startsWith("Salesforce") &&
                        t(SOURCE_KIND_LABELS[metric.source.kind]),
                    context,
                ]
                    .filter(Boolean)
                    .join(" · ")}
            </p>
        </article>
    );
}

/** One line for a measure with nothing to show yet, and why. */
function PendingRow({
    metric,
    value,
}: {
    metric: ImpactMetric;
    value: MetricValue | undefined;
}) {
    const t = useT();
    const reason =
        metric.status === "needsDefinition" ||
        value?.unavailableReason === "needsDefinition"
            ? "Needs definition"
            : value?.unavailableReason === "suppressed"
              ? "Hidden for privacy (small group)"
              : (metric.emptyHint ?? "Not published yet");
    return (
        <li className="text-xs leading-snug text-neutral-600">
            <span className="font-semibold text-bhg-ink">{t(metric.label)}</span>
            {": "}
            {t(metric.caption)} ({t(reason)})
        </li>
    );
}

/**
 * Extra measures for the selected area (#129): BHG's own Salesforce housing
 * metrics, the other public baselines from BHG's tables, and HG survey
 * measures. Measures with a figure get a card; the rest are listed below.
 */
export default function DetailMetrics({
    areaConfig,
    metrics,
    values,
    breakdowns,
}: DetailMetricsProps) {
    const t = useT();
    if (metrics.length === 0) return null;
    const hasFigure = (m: ImpactMetric) =>
        numberOf(values[m.id]) != null || Boolean(breakdowns?.[m.id]?.length);
    const shown = metrics.filter(hasFigure);
    const pending = metrics.filter((m) => !hasFigure(m));
    const title = t("More {area} measures", { area: t(areaConfig.name) });

    return (
        <section
            aria-label={title}
            className="rounded-2xl border border-black/5 bg-white p-4 shadow-xs"
        >
            <h2 className="text-base font-extrabold tracking-tight text-bhg-ink">
                {title}
            </h2>
            {shown.length > 0 && (
                <div className="mt-3 grid grid-flow-row-dense grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {shown.map((metric) => (
                        <DetailCard
                            key={metric.id}
                            metric={metric}
                            value={values[metric.id]}
                            breakdown={breakdowns?.[metric.id]}
                        />
                    ))}
                </div>
            )}
            {pending.length > 0 && (
                <div className="mt-4">
                    <h3 className="text-xs font-bold text-bhg-ink">
                        {t("Not available yet")}
                    </h3>
                    <ul className="mt-1.5 flex flex-col gap-1">
                        {pending.map((metric) => (
                            <PendingRow
                                key={metric.id}
                                metric={metric}
                                value={values[metric.id]}
                            />
                        ))}
                    </ul>
                </div>
            )}
        </section>
    );
}
