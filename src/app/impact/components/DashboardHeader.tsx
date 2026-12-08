"use client";

import { AREA_SHORT_LABELS, PLACE_LABELS } from "@/lib/impact/format";
import { AREA_CONFIGS, type PromiseProgress } from "@/lib/impact/metrics";
import {
    IMPACT_PLACES,
    type Area,
    type ImpactDashboardQuery,
    type PlaceFilter,
} from "@/lib/impact/query";

type DashboardHeaderProps = {
    query: ImpactDashboardQuery;
    promise: PromiseProgress | null;
    hasSampleData: boolean;
    onSelectArea: (area: Area) => void;
    onSelectPlace: (place: PlaceFilter) => void;
};

const VISIBLE_PLACES = IMPACT_PLACES.filter((p) => p !== "Massachusetts");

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
    const startYear = promise?.startYear ?? 2026;
    const endYear = promise?.endYear ?? 2035;
    const goal = promise?.goal ?? 10000;
    const current = promise?.currentCount ?? null;

    const fillPct =
        current != null && goal > 0
            ? Math.max(4, Math.min(100, Math.round((current / goal) * 100)))
            : 6;

    return (
        <div
            className={`rounded-2xl border border-black/5 bg-white px-5 py-3 shadow-xs ${className}`}
        >
            <p className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                Village Promise {endYear}
            </p>
            <p className="mt-0.5 text-xs text-bhg-ink">
                <span className="text-sm font-extrabold tabular-nums">
                    {goal.toLocaleString("en-US")}
                </span>{" "}
                children and families moving from crisis to stability
            </p>
            <p className="mt-1 text-[11px] text-neutral-500">
                {current != null ? (
                    <>
                        Progress:{" "}
                        <span className="font-semibold text-bhg-ink tabular-nums">
                            {current.toLocaleString("en-US")}
                        </span>
                        {promise?.sample ? " ◊" : ""}
                    </>
                ) : promise?.sample ? (
                    <>Progress: [ADD COUNT] ◊</>
                ) : (
                    <>Progress: pending definition</>
                )}
            </p>
            <div className="mt-2 flex items-center gap-2 text-[10px] font-medium text-neutral-500 tabular-nums">
                <span>{startYear}</span>
                <div
                    role="progressbar"
                    aria-label="Village Promise 2035 progress"
                    aria-valuemin={0}
                    aria-valuemax={goal}
                    aria-valuenow={current ?? 0}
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

export default function DashboardHeader({
    query,
    promise,
    hasSampleData,
    onSelectArea,
    onSelectPlace,
}: DashboardHeaderProps) {
    return (
        <header className="w-full">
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
                            Community Impact Dashboard
                        </h1>
                        <p className="text-xs text-neutral-500">
                            Higher Ground · Roxbury, Dorchester, Mattapan
                        </p>
                    </div>
                </div>

                <VillagePromiseCard promise={promise} />

                <div className="flex items-center justify-end gap-2">
                    <nav
                        aria-label="Neighborhood filter"
                        className="inline-flex items-center gap-0.5 rounded-full border border-black/5 bg-white p-1 shadow-xs"
                    >
                        {VISIBLE_PLACES.map((p) => {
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
                                    {PLACE_LABELS[p].desktop}
                                </button>
                            );
                        })}
                    </nav>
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
                                Impact Dashboard
                            </h1>
                            <p className="truncate text-xs text-neutral-500">
                                Village Promise {promise?.endYear ?? 2035}
                            </p>
                        </div>
                    </div>

                    {hasSampleData && (
                        <span className="shrink-0 whitespace-nowrap rounded-full bg-bhg-yellow px-3 py-1 text-xs font-bold text-bhg-ink shadow-xs">
                            Sample data
                        </span>
                    )}
                </div>

                {/* Horizontally scrolling impact area pills */}
                <nav
                    aria-label="Impact areas"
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
                                {AREA_SHORT_LABELS[area.id]}
                            </button>
                        );
                    })}
                </nav>

                {/* Neighborhood segmented control */}
                <nav
                    aria-label="Neighborhood filter"
                    className="grid grid-cols-4 gap-0.5 rounded-xl border border-black/10 bg-white p-1 shadow-xs"
                >
                    {VISIBLE_PLACES.map((p) => {
                        const active = query.place === p;
                        return (
                            <button
                                key={p}
                                type="button"
                                aria-pressed={active}
                                onClick={() => onSelectPlace(p)}
                                className={`cursor-pointer whitespace-nowrap rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition ${
                                    active
                                        ? "bg-bhg-pink text-bhg-ink shadow-xs"
                                        : "text-neutral-600 hover:text-bhg-ink"
                                }`}
                            >
                                {PLACE_LABELS[p].mobile}
                            </button>
                        );
                    })}
                </nav>
            </div>
        </header>
    );
}
