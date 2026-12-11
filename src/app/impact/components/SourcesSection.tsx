"use client";

import {
    AREA_CONFIGS,
    IMPACT_METRICS,
    LAYER_META,
    type ImpactMetric,
} from "@/lib/impact/metrics";
import type { Area } from "@/lib/impact/query";
import { SOURCE_KIND_LABELS } from "@/lib/impact/sources";
import { YEAR_BASIS } from "@/lib/impact/years";

const AGGREGATION_LABELS: Record<ImpactMetric["aggregation"], string> = {
    pointInTime: "That year only",
    cumulative: "Through that year",
};

function measureName(metric: ImpactMetric) {
    return metric.role === "kpi"
        ? `${LAYER_META[metric.layer].label}: ${metric.caption}`
        : metric.label;
}

function SourcesTable({ metrics }: { metrics: ImpactMetric[] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[11px]">
                <thead>
                    <tr className="border-b border-black/10 text-[10px] tracking-wider text-neutral-500 uppercase">
                        <th className="py-2 pr-3 font-bold">Measure</th>
                        <th className="py-2 pr-3 font-bold">Source</th>
                        <th className="py-2 pr-3 font-bold">Type</th>
                        <th className="py-2 pr-3 font-bold">Updated</th>
                        <th className="py-2 pr-3 font-bold">Year shows</th>
                        <th className="py-2 font-bold">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-black/5 align-top">
                    {metrics.map((m) => (
                        <tr key={m.id}>
                            <td className="py-2 pr-3 text-bhg-ink">{measureName(m)}</td>
                            <td className="py-2 pr-3 text-bhg-ink">
                                {m.source.url ? (
                                    <a
                                        href={m.source.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="underline decoration-bhg-pink/60 underline-offset-2 hover:text-bhg-pink"
                                    >
                                        {m.source.name}
                                    </a>
                                ) : (
                                    m.source.name
                                )}
                                {m.source.note && (
                                    <span className="mt-0.5 block text-[10px] text-neutral-500">
                                        {m.source.note}
                                    </span>
                                )}
                            </td>
                            <td className="py-2 pr-3 whitespace-nowrap">
                                {SOURCE_KIND_LABELS[m.source.kind]}
                            </td>
                            <td className="py-2 pr-3 whitespace-nowrap capitalize">
                                {m.source.cadence}
                            </td>
                            <td className="py-2 pr-3 whitespace-nowrap">
                                {m.estimate === "acs5"
                                    ? "5-year estimate"
                                    : AGGREGATION_LABELS[m.aggregation]}
                            </td>
                            <td className="py-2 whitespace-nowrap">
                                {m.status === "needsDefinition"
                                    ? "Needs definition"
                                    : "Defined"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/**
 * "Sources" (#129, Nicole's ask): which variable comes from where. Rendered in
 * the definitions area under the dashboard, from the metric registry.
 */
export default function SourcesSection({
    area,
    publicDataRetrieved,
}: {
    area: Area;
    /** Date the public data snapshot was retrieved (YYYY-MM-DD). */
    publicDataRetrieved?: string;
}) {
    const areaName = AREA_CONFIGS.find((a) => a.id === area)?.name ?? area;
    return (
        <section
            id="sources"
            aria-label="Sources"
            className="rounded-2xl border border-black/5 bg-white p-4 shadow-xs lg:p-5"
        >
            <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                Sources
            </h2>
            <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-neutral-600">
                Where each {areaName} number comes from. Every value on the page
                says which year it describes; when a public source hasn&apos;t
                published the selected year yet, its latest year is shown and
                labeled. Years are {YEAR_BASIS === "fiscal" ? "fiscal" : "calendar"} years.
                {publicDataRetrieved
                    ? ` Public data snapshot retrieved ${publicDataRetrieved}.`
                    : ""}{" "}
                BHG counts are rounded to the nearest 5, and groups under 10
                are hidden for privacy.
            </p>
            <div className="mt-3">
                <SourcesTable metrics={IMPACT_METRICS.filter((m) => m.area === area)} />
            </div>
            <details className="mt-3">
                <summary className="cursor-pointer text-[11px] font-semibold text-bhg-ink">
                    Sources for all six impact areas
                </summary>
                <div className="mt-2 flex flex-col gap-4">
                    {AREA_CONFIGS.filter((a) => a.id !== area).map((a) => (
                        <div key={a.id}>
                            <p className="mb-1 text-[10px] font-bold tracking-wider text-bhg-pink uppercase">
                                {a.name}
                            </p>
                            <SourcesTable
                                metrics={IMPACT_METRICS.filter((m) => m.area === a.id)}
                            />
                        </div>
                    ))}
                </div>
            </details>
        </section>
    );
}
