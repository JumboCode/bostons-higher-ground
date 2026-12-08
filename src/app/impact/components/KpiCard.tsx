"use client";

import { resolveKpiDisplay } from "@/lib/impact/format";
import {
    LAYER_META,
    type ImpactMetric,
    type LayerAccent,
    type MetricValue,
} from "@/lib/impact/metrics";

const ACCENT_BORDER: Record<LayerAccent, string> = {
    pink: "border-t-bhg-pink",
    teal: "border-t-bhg-teal",
    yellow: "border-t-bhg-yellow",
    ink: "border-t-bhg-ink",
};

type KpiCardProps = {
    metric: ImpactMetric;
    value: MetricValue | undefined;
    /** On phone (PDF page 2), value and caption sit side-by-side. */
    horizontal?: boolean;
};

export default function KpiCard({
    metric,
    value,
    horizontal = false,
}: KpiCardProps) {
    const meta = LAYER_META[metric.layer];
    const display = resolveKpiDisplay(metric, value);

    return (
        <article
            className={`flex flex-col rounded-2xl border border-black/5 border-t-[3px] bg-white p-4 shadow-xs ${ACCENT_BORDER[meta.accent]}`}
        >
            <div className="flex items-start justify-between gap-2">
                <h2 className="text-[10px] font-bold tracking-wider text-bhg-ink uppercase">
                    {meta.label}
                </h2>
                {display.isSample && (
                    <span className="shrink-0 text-[10px] font-medium text-neutral-500">
                        ◊ sample
                    </span>
                )}
            </div>
            <p className="mt-0.5 text-[11px] text-neutral-500">
                {meta.question}
            </p>

            <div
                className={
                    horizontal
                        ? "mt-3 flex items-baseline gap-3.5"
                        : "mt-3 flex flex-1 flex-col justify-between"
                }
            >
                <p
                    className={`font-extrabold tracking-tight text-bhg-ink tabular-nums ${
                        horizontal ? "text-3xl shrink-0" : "text-2xl xl:text-3xl"
                    }`}
                >
                    {display.text}
                </p>
                <p
                    className={`text-xs leading-snug text-neutral-600 ${
                        horizontal ? "" : "mt-1.5"
                    }`}
                >
                    {display.caption}
                </p>
            </div>

            {display.needsDefinition && (
                <div className="mt-2.5">
                    <span className="inline-block rounded-full bg-bhg-yellow-200 px-2.5 py-0.5 text-[10px] font-bold text-bhg-ink">
                        Needs definition
                    </span>
                </div>
            )}
        </article>
    );
}
