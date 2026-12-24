"use client";

import { resolveKpiDisplay } from "@/lib/impact/format";
import {
    LAYER_META,
    type ImpactMetric,
    type LayerAccent,
    type MetricValue,
} from "@/lib/impact/metrics";

import ChangeBadge from "./ChangeBadge";
import { useT } from "./LanguageProvider";

const ACCENT_BAR: Record<LayerAccent, string> = {
    pink: "bg-bhg-pink",
    teal: "bg-bhg-teal",
    yellow: "bg-bhg-yellow",
    ink: "bg-bhg-ink",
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
    const t = useT();
    const meta = LAYER_META[metric.layer];
    const display = resolveKpiDisplay(metric, value, t);

    return (
        <article className="flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-xs">
            <div aria-hidden className={`h-1 w-full ${ACCENT_BAR[meta.accent]}`} />
            <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                    <h2 className="text-[11px] font-bold tracking-wider text-bhg-ink uppercase">
                        {t(meta.label)}
                    </h2>
                    {display.isSample && (
                        <span className="shrink-0 text-[10px] font-medium text-neutral-500">
                            ◊ {t("sample")}
                        </span>
                    )}
                </div>
                <p className="mt-0.5 text-xs text-neutral-500">
                    {t(meta.question)}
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
                            horizontal
                                ? "shrink-0 text-4xl"
                                : "text-2xl xl:text-3xl"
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

                {(display.context || value?.change != null) && (
                    <div className="mt-2 flex flex-col gap-0.5">
                        <ChangeBadge value={value} />
                        {display.context && (
                            <p className="text-[10px] leading-snug text-neutral-500">
                                {display.context}
                            </p>
                        )}
                    </div>
                )}

                {display.needsDefinition && (
                    <div className="mt-2.5">
                        <span className="inline-block rounded-full bg-bhg-yellow-200 px-2.5 py-0.5 text-[10px] font-bold text-bhg-ink">
                            {t("Needs definition")}
                        </span>
                    </div>
                )}
            </div>
        </article>
    );
}
