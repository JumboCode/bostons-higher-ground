"use client";

import {
    LIFE_STAGE_LABELS,
    LIFE_STAGE_ORDER,
} from "@/lib/impact/format";
import type {
    AreaConfig,
    ImpactMetric,
    LifeStage,
    MetricValue,
} from "@/lib/impact/metrics";
import type { Translate } from "@/lib/impact/i18n/translate";

import { useT } from "./LanguageProvider";

type ComparisonChartProps = {
    areaConfig: AreaConfig;
    metrics: ImpactMetric[];
    values: Record<string, MetricValue>;
};

type RowEntry = {
    metric: ImpactMetric;
    value: MetricValue;
};

function clampPct(n: number): number {
    return Math.max(0, Math.min(100, n));
}

/** Screen-reader text for a percentage that may be missing. */
function pctLabel(n: number | null | undefined, t: Translate): string {
    return n != null ? `${Math.round(n)}%` : t("unavailable");
}

function ComparisonRow({ metric, value }: RowEntry) {
    const t = useT();
    const baseline = value.baseline ?? null;
    const network = value.network ?? null;
    const benchmark = value.benchmark ?? null;
    const sampleMark = value.sample ? " ◊" : "";

    return (
        <div className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)_auto] items-center gap-3 py-1.5">
            <div className="min-w-0">
                <p className="text-xs font-semibold leading-tight text-bhg-ink">
                    {t(metric.label)}
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-neutral-500">
                    {t(metric.caption)}
                </p>
                {(value.asOfLabel || value.benchmarkLabel || value.networkLabel) && (
                    <p className="mt-0.5 text-[10px] leading-snug text-neutral-400">
                        {[
                            value.asOfLabel &&
                                `${t(value.asOfLabel)}${value.geography ? `, ${t(value.geography)}` : ""}`,
                            value.networkLabel && `${t("teal")}: ${t(value.networkLabel)}`,
                            value.benchmarkLabel && `${t("tick")}: ${t(value.benchmarkLabel)}`,
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                )}
            </div>

            <div
                className="relative flex flex-col gap-1.5 py-0.5"
                role="img"
                aria-label={`${t(metric.label)}: ${t("Community baseline")} ${pctLabel(baseline, t)}, ${t("Network participants")} ${pctLabel(network, t)}${benchmark != null ? `, ${t("Benchmark")} ${benchmark}%` : ""}`}
            >
                {/* Community baseline bar (pink) */}
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-bhg-canvas">
                    {baseline != null && (
                        <div
                            className="h-full rounded-full bg-bhg-pink transition-all"
                            style={{ width: `${clampPct(baseline)}%` }}
                        />
                    )}
                </div>

                {/* Network participants bar (teal) */}
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-bhg-canvas">
                    {network != null && (
                        <div
                            className="h-full rounded-full bg-bhg-teal transition-all"
                            style={{ width: `${clampPct(network)}%` }}
                        />
                    )}
                </div>

                {/* Benchmark tick (near-black) */}
                {benchmark != null && (
                    <span
                        title={
                            value.benchmarkLabel
                                ? t(value.benchmarkLabel)
                                : `${t("Benchmark")}: ${benchmark}%`
                        }
                        aria-hidden
                        className="pointer-events-none absolute top-0 bottom-0 w-0.5 -translate-x-1/2 rounded-full bg-bhg-ink"
                        style={{ left: `${clampPct(benchmark)}%` }}
                    />
                )}
            </div>

            <div className="flex w-14 flex-col items-end gap-0.5 text-right text-[11px] font-bold tabular-nums">
                <span className="leading-tight text-bhg-pink-dark">
                    {baseline != null
                        ? `${Math.round(baseline)}%${sampleMark}`
                        : "—"}
                </span>
                <span className="leading-tight text-bhg-teal-dark">
                    {network != null
                        ? `${Math.round(network)}%${sampleMark}`
                        : "—"}
                </span>
            </div>
        </div>
    );
}

export default function ComparisonChart({
    areaConfig,
    metrics,
    values,
}: ComparisonChartProps) {
    const t = useT();
    const entries: RowEntry[] = metrics
        .map((metric) => ({ metric, value: values[metric.id] }))
        .filter(
            (e): e is RowEntry =>
                Boolean(e.value) &&
                (e.value.baseline != null || e.value.network != null)
        );

    const hasLifeStages = entries.some((e) => e.metric.lifeStage != null);

    return (
        <section
            aria-label={t("Community baseline vs. network participants")}
            className="flex flex-col rounded-2xl border border-black/5 bg-white p-4 shadow-xs"
        >
            <div>
                <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                    {t("Community baseline vs. network participants")}
                </h2>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                    {t("Share meeting each goal, %")}
                </p>
                {/* The sidebar legend is desktop-only; phones get this one. */}
                {entries.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-700 lg:hidden">
                        <li className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className="h-2 w-4 shrink-0 rounded-full bg-bhg-pink"
                            />
                            {t("Community baseline")}
                        </li>
                        <li className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className="h-2 w-4 shrink-0 rounded-full bg-bhg-teal"
                            />
                            {t("Network participants")}
                        </li>
                        {entries.some((e) => e.value.benchmark != null) && (
                            <li className="flex items-center gap-1.5">
                                <span
                                    aria-hidden
                                    className="flex w-4 shrink-0 justify-center"
                                >
                                    <span className="h-3.5 w-0.5 rounded-full bg-bhg-ink" />
                                </span>
                                {t("Benchmark")}
                            </li>
                        )}
                    </ul>
                )}
            </div>

            {entries.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black/10 bg-bhg-canvas/60 px-4 py-10 text-center">
                    <p className="text-xs font-semibold text-bhg-ink">
                        {t("No comparison data yet")}
                    </p>
                    <p className="mt-1 max-w-xs text-[11px] text-neutral-500">
                        {areaConfig.metricStatus === "needsDefinition"
                            ? t(
                                  "Outcome measures for {area} still need definition with BHG partners.",
                                  { area: t(areaConfig.name) }
                              )
                            : t(
                                  "Baseline and participant comparisons for {area} will appear here once published.",
                                  { area: t(areaConfig.name) }
                              )}
                    </p>
                </div>
            ) : hasLifeStages ? (
                <div className="mt-3 flex flex-col gap-3">
                    {LIFE_STAGE_ORDER.map((stage: LifeStage) => {
                        const group = entries.filter(
                            (e) => e.metric.lifeStage === stage
                        );
                        if (group.length === 0) return null;
                        return (
                            <div key={stage}>
                                <p className="mb-1 text-[10px] font-bold tracking-wider text-bhg-pink-dark uppercase">
                                    {t(LIFE_STAGE_LABELS[stage])}
                                </p>
                                <div className="divide-y divide-black/5">
                                    {group.map((entry) => (
                                        <ComparisonRow
                                            key={entry.metric.id}
                                            metric={entry.metric}
                                            value={entry.value}
                                        />
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="mt-3 divide-y divide-black/5">
                    {entries.map((entry) => (
                        <ComparisonRow
                            key={entry.metric.id}
                            metric={entry.metric}
                            value={entry.value}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
