"use client";

import type { AreaConfig } from "@/lib/impact/metrics";

import { useT } from "./LanguageProvider";

export default function FooterStrip({ areaConfig }: { areaConfig: AreaConfig }) {
    const t = useT();
    const isDefined = areaConfig.metricStatus === "defined";

    return (
        <section
            aria-label={t("About this impact area")}
            className="grid grid-cols-1 gap-4 rounded-2xl border border-black/5 bg-white px-5 py-4 shadow-xs lg:grid-cols-[1.2fr_auto_1.5fr] lg:items-start lg:gap-6"
        >
            <div>
                <p className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                    {t("Network activity")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-bhg-ink">
                    {t(areaConfig.networkActivity)}
                </p>
            </div>

            <div className="lg:border-x lg:border-black/5 lg:px-6">
                <p className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                    {t("Metric status")}
                </p>
                <span
                    className={`mt-1.5 inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                        isDefined
                            ? "bg-bhg-mint-100 text-bhg-teal-dark"
                            : "bg-bhg-yellow-200 text-bhg-ink"
                    }`}
                >
                    {isDefined ? t("Defined") : t("Needs definition")}
                </span>
            </div>

            <div>
                <p className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                    {t("Measures")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-bhg-ink">
                    {t(areaConfig.measuresSummary)}
                </p>
            </div>
        </section>
    );
}
