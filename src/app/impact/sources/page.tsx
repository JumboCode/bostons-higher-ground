/*
    Purpose: where every /impact number comes from (Nicole's ask, #129), on its
    own public page so the dashboard stays short. Static registry only: no
    database access. Keeps the dashboard's filters for the way back.
*/

import type { Metadata } from "next";
import Link from "next/link";

import { getRequestMessages } from "@/lib/impact/i18n/server";
import { createTranslate, type Translate } from "@/lib/impact/i18n/translate";
import {
    AREA_CONFIGS,
    IMPACT_METRICS,
    LAYER_META,
    type ImpactMetric,
} from "@/lib/impact/metrics";
import { PUBLIC_SNAPSHOT } from "@/lib/impact/publicBaselines";
import {
    backToDashboardHref,
    parseImpactQuery,
    type RawImpactSearchParams,
} from "@/lib/impact/query";
import { SOURCE_KIND_LABELS } from "@/lib/impact/sources";
import { YEAR_BASIS } from "@/lib/impact/years";

import { LanguageProvider } from "../components/LanguageProvider";
import LanguageSelect from "../components/LanguageSelect";

export const metadata: Metadata = {
    title: "Impact data sources | Boston's Higher Ground",
};

const AGGREGATION_LABELS: Record<ImpactMetric["aggregation"], string> = {
    pointInTime: "That year only",
    cumulative: "Through that year",
};

const COLUMNS = ["Measure", "Source", "Type", "Updated", "Year shows", "Status"];

function measureName(metric: ImpactMetric, t: Translate) {
    return metric.role === "kpi"
        ? `${t(LAYER_META[metric.layer].label)}: ${t(metric.caption)}`
        : t(metric.label);
}

function SourcesTable({ metrics, t }: { metrics: ImpactMetric[]; t: Translate }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead>
                    <tr className="border-b border-black/10 text-neutral-600">
                        {COLUMNS.map((c) => (
                            <th key={c} scope="col" className="py-2 pr-3 font-bold">
                                {t(c)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-black/5 align-top">
                    {metrics.map((m) => (
                        <tr key={m.id}>
                            <td className="py-2 pr-3">{measureName(m, t)}</td>
                            <td className="py-2 pr-3">
                                {m.source.url ? (
                                    <a
                                        href={m.source.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="underline decoration-bhg-pink/60 underline-offset-2 hover:text-bhg-pink-dark"
                                    >
                                        {t(m.source.name)}
                                    </a>
                                ) : (
                                    t(m.source.name)
                                )}
                                {m.source.note && (
                                    <span className="mt-0.5 block text-[11px] text-neutral-600">
                                        {t(m.source.note)}
                                    </span>
                                )}
                            </td>
                            <td className="py-2 pr-3">
                                {t(SOURCE_KIND_LABELS[m.source.kind])}
                            </td>
                            <td className="py-2 pr-3">{t(m.source.cadence)}</td>
                            <td className="py-2 pr-3">
                                {m.estimate === "acs5"
                                    ? t("5-year estimate")
                                    : t(AGGREGATION_LABELS[m.aggregation])}
                            </td>
                            <td className="py-2">
                                {m.status === "needsDefinition"
                                    ? t("Needs definition")
                                    : t("Defined")}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default async function ImpactSources({
    searchParams,
}: {
    searchParams: Promise<RawImpactSearchParams>;
}) {
    const [params, { locale, messages }] = await Promise.all([
        searchParams,
        getRequestMessages(),
    ]);
    const t = createTranslate(messages);
    // The area the visitor came from is listed first.
    const { area } = parseImpactQuery(params);
    const areas = [
        ...AREA_CONFIGS.filter((a) => a.id === area),
        ...AREA_CONFIGS.filter((a) => a.id !== area),
    ];

    return (
        <main lang={locale} className="min-h-screen bg-bhg-canvas text-bhg-ink">
            <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5 px-4 py-6 lg:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href={backToDashboardHref(params)}
                        className="text-sm font-semibold text-bhg-pink-dark underline underline-offset-2"
                    >
                        {t("Back to the dashboard")}
                    </Link>
                    <LanguageProvider locale={locale} messages={messages}>
                        <LanguageSelect />
                    </LanguageProvider>
                </div>

                <div>
                    <h1 className="text-xl font-extrabold tracking-tight">
                        {t("Where the numbers come from")}
                    </h1>
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-neutral-700">
                        {t("Every value on the dashboard says which year it describes. When a public source hasn't published the selected year yet, its latest year is shown and labeled.")}{" "}
                        {YEAR_BASIS === "fiscal"
                            ? t("Years are fiscal years.")
                            : t("Years are calendar years.")}{" "}
                        {t("BHG counts are rounded to the nearest 5, and groups under 10 are hidden for privacy.")}{" "}
                        {t("Public data was last updated on {date}.", {
                            date: PUBLIC_SNAPSHOT.retrieved,
                        })}
                    </p>
                </div>

                {areas.map((a) => (
                    <section
                        key={a.id}
                        aria-labelledby={`sources-${a.id}`}
                        className="rounded-2xl border border-black/5 bg-white p-4 shadow-xs lg:p-5"
                    >
                        <h2 id={`sources-${a.id}`} className="mb-2 text-base font-extrabold">
                            {t(a.name)}
                        </h2>
                        <SourcesTable
                            metrics={IMPACT_METRICS.filter((m) => m.area === a.id)}
                            t={t}
                        />
                    </section>
                ))}
            </div>
        </main>
    );
}
