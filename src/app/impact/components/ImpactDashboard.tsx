"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import {
    getAreaConfig,
    getComparisonMetricsForArea,
    getDetailMetricsForArea,
    getKpiMetricsForArea,
    type ImpactDashboardPayload,
    type ImpactLayer,
} from "@/lib/impact/metrics";
import {
    DEFAULT_YEAR,
    impactDashboardHref,
    sourcesHref,
    type Area,
    type ImpactDashboardQuery,
    type PlaceFilter,
} from "@/lib/impact/query";

import AreaSidebar from "./AreaSidebar";
import ComparisonChart from "./ComparisonChart";
import DashboardHeader, { VillagePromiseCard } from "./DashboardHeader";
import DetailMetrics from "./DetailMetrics";
import DosageChart from "./DosageChart";
import FooterStrip from "./FooterStrip";
import KpiCard from "./KpiCard";
import { useT } from "./LanguageProvider";
import MapPanel from "./MapPanel";
import MobileTabBar from "./MobileTabBar";

type ImpactDashboardProps = {
    payload: ImpactDashboardPayload;
};

export default function ImpactDashboard({ payload }: ImpactDashboardProps) {
    const t = useT();
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [optimisticQuery, setOptimisticQuery] = useOptimistic<
        ImpactDashboardQuery,
        Partial<ImpactDashboardQuery>
    >(payload.query, (state, patch) => ({
        area: patch.area ?? state.area,
        place: patch.place ?? state.place,
        year: patch.year ?? state.year,
    }));

    // Phone bottom tab bar state (one layer at a time on mobile; PDF page 2).
    const [mobileLayer, setMobileLayer] = useState<ImpactLayer>("baseline");

    // #129: the server's current reporting year (dropped from the URL).
    const defaultYear =
        payload.defaultYear ??
        (payload.availableYears.includes(DEFAULT_YEAR)
            ? DEFAULT_YEAR
            : (payload.availableYears[0] ?? DEFAULT_YEAR));

    const navigate = (patch: Partial<ImpactDashboardQuery>) => {
        const href = impactDashboardHref(patch, optimisticQuery, defaultYear);
        startTransition(() => {
            setOptimisticQuery(patch);
            router.push(href, { scroll: false });
        });
    };

    const handleSelectArea = (area: Area) => navigate({ area });
    const handleSelectPlace = (place: PlaceFilter) => navigate({ place });
    const handleSelectYear = (year: string) => navigate({ year });

    const areaConfig = getAreaConfig(payload.query.area);
    const kpiMetrics = getKpiMetricsForArea(payload.query.area);
    const comparisonMetrics = getComparisonMetricsForArea(payload.query.area);
    const detailMetrics = getDetailMetricsForArea(payload.query.area);

    const activeMobileKpi =
        kpiMetrics.find((m) => m.layer === mobileLayer) ?? kpiMetrics[0];

    return (
        <div
            className={`mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 pt-4 pb-24 transition-opacity lg:px-6 lg:py-6 ${
                isPending ? "opacity-80" : "opacity-100"
            }`}
        >
            <DashboardHeader
                query={optimisticQuery}
                availableYears={payload.availableYears}
                promise={payload.promise}
                hasSampleData={payload.hasSampleData}
                onSelectArea={handleSelectArea}
                onSelectPlace={handleSelectPlace}
                onSelectYear={handleSelectYear}
                yearBasis={payload.yearBasis}
            />

            {/* What the visitor is looking at (moved here from the sidebar tabs). */}
            <div className="lg:pl-61">
                <h2 className="text-lg font-extrabold tracking-tight text-bhg-ink">
                    {t(areaConfig.name)}
                </h2>
                <p className="text-sm text-neutral-600">{t(areaConfig.subtitle)}</p>
            </div>

            {/* Desktop layout (PDF page 1): left rail + 5 KPIs + 3 panels + footer strip */}
            <div className="hidden lg:flex lg:items-start lg:gap-5">
                <AreaSidebar
                    activeArea={optimisticQuery.area}
                    onSelectArea={handleSelectArea}
                    hasSampleData={payload.hasSampleData}
                />

                <div className="flex min-w-0 flex-1 flex-col gap-4">
                    <section
                        aria-label="Five measurement layers"
                        className="grid grid-cols-5 gap-3"
                    >
                        {kpiMetrics.map((metric) => (
                            <KpiCard
                                key={metric.id}
                                metric={metric}
                                value={payload.values[metric.id]}
                            />
                        ))}
                    </section>

                    <div className="grid grid-cols-12 gap-4">
                        <div className="col-span-4 flex flex-col [&>*]:flex-1">
                            <MapPanel
                                area={payload.query.area}
                                place={payload.query.place}
                                year={payload.query.year}
                                data={payload.mapData}
                                onSelectPlace={handleSelectPlace}
                            />
                        </div>
                        <div className="col-span-5 flex flex-col [&>*]:flex-1">
                            <ComparisonChart
                                areaConfig={areaConfig}
                                metrics={comparisonMetrics}
                                values={payload.values}
                            />
                        </div>
                        <div className="col-span-3 flex flex-col [&>*]:flex-1">
                            <DosageChart
                                areaConfig={areaConfig}
                                dosage={payload.dosage}
                            />
                        </div>
                    </div>

                    <DetailMetrics
                        areaConfig={areaConfig}
                        metrics={detailMetrics}
                        values={payload.values}
                        breakdowns={payload.breakdowns}
                    />

                    <FooterStrip areaConfig={areaConfig} />
                </div>
            </div>

            {/* Phone layout (PDF page 2): one layer at a time via bottom tab bar */}
            <div className="flex flex-col gap-4 lg:hidden">
                {activeMobileKpi && (
                    <KpiCard
                        metric={activeMobileKpi}
                        value={payload.values[activeMobileKpi.id]}
                        horizontal
                    />
                )}

                {mobileLayer === "baseline" && (
                    <MapPanel
                        key="mobile-map-need"
                        area={payload.query.area}
                        place={payload.query.place}
                        year={payload.query.year}
                        data={payload.mapData}
                        onSelectPlace={handleSelectPlace}
                        initialMode="need"
                    />
                )}

                {mobileLayer === "reach" && (
                    <>
                        <MapPanel
                            key="mobile-map-reach"
                            area={payload.query.area}
                            place={payload.query.place}
                            year={payload.query.year}
                            data={payload.mapData}
                            onSelectPlace={handleSelectPlace}
                            initialMode="reach"
                        />
                        <FooterStrip areaConfig={areaConfig} />
                    </>
                )}

                {mobileLayer === "dosage" && (
                    <DosageChart
                        areaConfig={areaConfig}
                        dosage={payload.dosage}
                    />
                )}

                {mobileLayer === "outcome" && (
                    <>
                        <ComparisonChart
                            areaConfig={areaConfig}
                            metrics={comparisonMetrics}
                            values={payload.values}
                        />
                        <DetailMetrics
                            areaConfig={areaConfig}
                            metrics={detailMetrics}
                            values={payload.values}
                            breakdowns={payload.breakdowns}
                        />
                    </>
                )}

                {mobileLayer === "longitudinal" && (
                    <>
                        <VillagePromiseCard promise={payload.promise} />
                        <FooterStrip areaConfig={areaConfig} />
                    </>
                )}
            </div>

            <p className="text-xs leading-relaxed text-neutral-600 lg:pl-61">
                {t("BHG counts are rounded to the nearest 5, and groups under 10 are hidden for privacy.")}{" "}
                <Link
                    href={sourcesHref(optimisticQuery, defaultYear)}
                    className="font-semibold text-bhg-pink-dark underline underline-offset-2"
                >
                    {t("See where every number comes from")}
                </Link>
            </p>

            <MobileTabBar
                activeLayer={mobileLayer}
                onSelectLayer={setMobileLayer}
            />
        </div>
    );
}
