"use client";

import { AREA_SHORT_LABELS, PLACE_LABELS } from "@/lib/impact/format";
import { AREA_CONFIGS, type PromiseProgress } from "@/lib/impact/metrics";
import {
    IMPACT_PLACES,
    type Area,
    type ImpactDashboardQuery,
    type PlaceFilter,
} from "@/lib/impact/query";
import { yearLabel, YEAR_BASIS, type YearBasis } from "@/lib/impact/years";

import { useT } from "./LanguageProvider";
import LanguageSelect from "./LanguageSelect";

type DashboardHeaderProps = {
    query: ImpactDashboardQuery;
    availableYears: string[];
    promise: PromiseProgress | null;
    hasSampleData: boolean;
    onSelectArea: (area: Area) => void;
    onSelectPlace: (place: PlaceFilter) => void;
    onSelectYear: (year: string) => void;
    /** #129: calendar or fiscal year labels. */
    yearBasis?: YearBasis;
};

/**
 * Village Promise 2035 north-star card.
 * Intentionally cross-area: never labeled as housing-only.
 */
export function VillagePromiseCard({
    promise,
    className = "",
}: {
    promise: PromiseProgress | null;
    className?: string;
}) {
    const t = useT();
    const startYear = promise?.startYear ?? 2026;
    const endYear = promise?.endYear ?? 2035;
    const goal = promise?.goal ?? 10000;
    const current = promise?.currentCount ?? null;

    const fillPct =
        current != null && current > 0 && goal > 0
            ? Math.max(4, Math.min(100, Math.round((current / goal) * 100)))
            : 0; // no count yet (or 0): an empty bar, never placeholder progress

    return (
        <div
            className={`rounded-2xl border border-black/5 bg-white px-5 py-3 shadow-xs ${className}`}
        >
            <p className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                {t("Village Promise")} {endYear}
            </p>
            <p className="mt-0.5 text-xs text-bhg-ink">
                <span className="text-sm font-extrabold tabular-nums">
                    {goal.toLocaleString("en-US")}
                </span>{" "}
                {t("children and families moving from crisis to stability")}
            </p>
            <p className="mt-1 text-[11px] text-neutral-500">
                {current != null ? (
                    <>
                        {t("Progress")}:{" "}
                        <span className="font-semibold text-bhg-ink tabular-nums">
                            {current.toLocaleString("en-US")}
                        </span>
                        {promise?.sample ? " ◊" : ""}
                    </>
                ) : promise?.sample ? (
                    <>{t("Progress")}: [ADD COUNT] ◊</>
                ) : (
                    <>{t("Progress")}: {t("pending definition")}</>
                )}
            </p>
            <div className="mt-2 flex items-center gap-2 text-[10px] font-medium text-neutral-500 tabular-nums">
                <span>{startYear}</span>
                <div
                    role="progressbar"
                    aria-label={`${t("Village Promise")} ${endYear}: ${t("Progress")}`}
                    aria-valuemin={0}
                    aria-valuemax={goal}
                    aria-valuenow={current ?? undefined}
                    aria-valuetext={
                        current == null ? t("Not yet counted") : undefined
                    }
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-bhg-pink-100"
                >
                    <div
                        className="h-full rounded-full bg-bhg-pink transition-all"
                        style={{ width: `${fillPct}%` }}
                    />
                </div>
                <span>{endYear}</span>
            </div>
        </div>
    );
}

function YearSelect({
    year,
    availableYears,
    onSelectYear,
    compact = false,
    yearBasis = YEAR_BASIS,
}: {
    year: string;
    availableYears: string[];
    onSelectYear: (year: string) => void;
    compact?: boolean;
    yearBasis?: YearBasis;
}) {
    const t = useT();
    return (
        <label
            className={`inline-flex shrink-0 items-center rounded-full border border-black/10 bg-white shadow-xs transition hover:border-bhg-pink/50 focus-within:ring-2 focus-within:ring-bhg-pink ${
                compact ? "px-2.5 py-1" : "px-3.5 py-1.5"
            }`}
        >
            <span className="sr-only">{t("Year")}</span>
            <select
                aria-label={t("Year")}
                value={year}
                onChange={(e) => onSelectYear(e.currentTarget.value)}
                className={`cursor-pointer bg-transparent pr-0.5 font-semibold text-bhg-ink focus:outline-none ${
                    compact ? "text-[11px]" : "text-xs"
                }`}
            >
                {availableYears.map((y) => (
                    <option key={y} value={y}>
                        {yearLabel(y, yearBasis)}
                    </option>
                ))}
            </select>
        </label>
    );
}

export default function DashboardHeader({
    query,
    availableYears,
    promise,
    hasSampleData,
    onSelectArea,
    onSelectPlace,
    onSelectYear,
    yearBasis,
}: DashboardHeaderProps) {
    const t = useT();
    return (
        <header className="flex w-full flex-col gap-3">
            <LanguageSelect />

            {/* Desktop header (PDF page 1) */}
            <div className="hidden lg:grid lg:grid-cols-[auto_minmax(280px,420px)_auto] lg:items-center lg:justify-between lg:gap-4">
                <div className="flex items-center gap-3">
                    <div
                        aria-hidden
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-bhg-pink text-base font-extrabold tracking-tight text-bhg-ink shadow-xs"
                    >
                        HG
                    </div>
                    <div>
                        <h1 className="text-xl leading-tight font-extrabold tracking-tight text-bhg-ink">
                            {t("Community Impact Dashboard")}
                        </h1>
                        <p className="text-xs text-neutral-500">
                            Higher Ground · Roxbury, Dorchester, Mattapan
                        </p>
                    </div>
                </div>

                <VillagePromiseCard promise={promise} />

                <div className="flex items-center justify-end gap-2">
                    <nav
                        aria-label={t("Neighborhood filter")}
                        className="inline-flex items-center gap-0.5 rounded-full border border-black/5 bg-white p-1 shadow-xs"
                    >
                        {IMPACT_PLACES.map((p) => {
                            const active = query.place === p;
                            return (
                                <button
                                    key={p}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => onSelectPlace(p)}
                                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                                        active
                                            ? "bg-bhg-pink text-bhg-ink shadow-xs"
                                            : "text-neutral-600 hover:text-bhg-ink"
                                    }`}
                                >
                                    {t(PLACE_LABELS[p].desktop)}
                                </button>
                            );
                        })}
                    </nav>
                    <YearSelect
                        year={query.year}
                        availableYears={availableYears}
                        onSelectYear={onSelectYear}
                        yearBasis={yearBasis}
                    />
                </div>
            </div>

            {/* Phone header (PDF page 2) */}
            <div className="flex flex-col gap-3 lg:hidden">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div
                            aria-hidden
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bhg-pink text-sm font-extrabold tracking-tight text-bhg-ink shadow-xs"
                        >
                            HG
                        </div>
                        <div className="min-w-0">
                            <h1 className="truncate text-base leading-tight font-extrabold tracking-tight text-bhg-ink">
                                {t("Impact Dashboard")}
                            </h1>
                            <p className="truncate text-xs text-neutral-500">
                                {t("Village Promise")} {promise?.endYear ?? 2035}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                        {hasSampleData && (
                            <span className="whitespace-nowrap rounded-full bg-bhg-yellow px-2.5 py-1 text-[11px] font-bold text-bhg-ink shadow-xs">
                                {t("Sample data")}
                            </span>
                        )}
                        <YearSelect
                            year={query.year}
                            availableYears={availableYears}
                            onSelectYear={onSelectYear}
                            yearBasis={yearBasis}
                            compact
                        />
                    </div>
                </div>

                {/* Horizontally scrolling impact area pills */}
                <nav
                    aria-label={t("Impact areas")}
                    className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    {AREA_CONFIGS.map((area) => {
                        const active = query.area === area.id;
                        return (
                            <button
                                key={area.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => onSelectArea(area.id)}
                                className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${
                                    active
                                        ? "bg-bhg-pink text-bhg-ink shadow-xs"
                                        : "border border-black/10 bg-white text-bhg-ink hover:border-bhg-pink/40"
                                }`}
                            >
                                {t(AREA_SHORT_LABELS[area.id])}
                            </button>
                        );
                    })}
                </nav>

                {/* Neighborhood segmented control (Massachusetts last) */}
                <nav
                    aria-label={t("Neighborhood filter")}
                    className="flex items-center justify-between gap-0.5 rounded-xl border border-black/10 bg-white p-1 shadow-xs"
                >
                    {IMPACT_PLACES.map((p) => {
                        const active = query.place === p;
                        return (
                            <button
                                key={p}
                                type="button"
                                aria-pressed={active}
                                onClick={() => onSelectPlace(p)}
                                className={`flex-auto cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition ${
                                    active
                                        ? "bg-bhg-pink text-bhg-ink shadow-xs"
                                        : "text-neutral-600 hover:text-bhg-ink"
                                }`}
                            >
                                {t(PLACE_LABELS[p].mobile)}
                            </button>
                        );
                    })}
                </nav>
            </div>
        </header>
    );
}
