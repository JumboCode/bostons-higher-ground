"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import ImpactMap from "@/components/ImpactMap";
import {
    MAP_AREAS,
    MAP_PLACES,
    type MapFilters,
    type HeatArea,
} from "@/lib/impact/heatMapShared";
import type { StatSection } from "@/lib/impact/stats";
import FilterSelect from "./FilterSelect";
import { HowWeCount, StatSectionCard } from "./StatRows";

export default function ImpactExplorer({
    filters,
    currentYear,
    map,
    minGroupSize,
    sections,
    statsPlace,
    timeframe,
}: {
    filters: MapFilters;
    currentYear: number;
    map: { areas: HeatArea[]; needEnabled: boolean; sample: boolean };
    minGroupSize: number;
    sections: StatSection[];
    statsPlace: string;
    timeframe: string;
}) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [shown, setShown] = useOptimistic(filters);
    function navigate(q: URLSearchParams) {
        router.push(q.size ? "/impact?" + q : "/impact", { scroll: false });
    }
    function filter(next: Partial<MapFilters>) {
        const values = { ...shown, ...next };
        const q = new URLSearchParams(window.location.search);
        for (const [key, defaultValue] of Object.entries({
            area: "learning",
            place: "all",
            year: currentYear,
        })) {
            const v = values[key as keyof MapFilters];
            if (v === defaultValue) q.delete(key);
            else q.set(key, String(v));
        }
        q.delete("town");
        startTransition(() => {
            setShown(values);
            navigate(q);
        });
    }
    function updateStats(key: string, value: string) {
        const q = new URLSearchParams(window.location.search);
        q.set(key, value);
        startTransition(() => navigate(q));
    }
    return (
        <div className="mx-auto max-w-7xl text-bhg-gray-300">
            <div className="mb-4 grid grid-cols-2 gap-2 [&>label:first-child]:col-span-2 sm:flex">
                <FilterSelect
                    label="Impact area"
                    value={shown.area}
                    options={Object.entries(MAP_AREAS).map(([value, m]) => ({
                        value,
                        label: m.label,
                    }))}
                    onChange={(v) => filter({ area: v as MapFilters["area"] })}
                />
                <FilterSelect
                    label="Place"
                    value={shown.place}
                    options={MAP_PLACES.map((value) => ({
                        value,
                        label: value === "all" ? "All neighborhoods" : value,
                    }))}
                    onChange={(place) => filter({ place })}
                />
                <FilterSelect
                    label="Year"
                    value={String(shown.year)}
                    options={Array.from(
                        { length: currentYear - 2018 + 1 },
                        (_, i) => ({
                            value: String(currentYear - i),
                            label: String(currentYear - i),
                        })
                    )}
                    onChange={(v) => filter({ year: Number(v) })}
                />
            </div>
            <div
                aria-busy={pending}
                className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
            >
                <ImpactMap
                    filters={filters}
                    {...map}
                    minGroupSize={minGroupSize}
                />
                <section aria-label="Statistics" className="grid min-w-0 gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>
                            {statsPlace === "all"
                                ? "Massachusetts"
                                : statsPlace}
                        </strong>
                        <FilterSelect
                            label="Housing statistics period"
                            value={timeframe}
                            options={[
                                { value: "allTime", label: "All time" },
                                {
                                    value: "pastTwoYears",
                                    label: "Past 2 years",
                                },
                                { value: "thisFY", label: "This fiscal year" },
                            ]}
                            onChange={(v) => updateStats("timeframe", v)}
                        />
                    </div>
                    {sections.map((section) => (
                        <StatSectionCard
                            key={section.title}
                            section={section}
                            selected={statsPlace}
                            onSelect={(place) =>
                                MAP_PLACES.includes(place)
                                    ? filter({ place })
                                    : updateStats("town", place)
                            }
                        />
                    ))}
                    <HowWeCount sections={sections} />
                </section>
            </div>
            <p className="mt-4 text-xs text-gray-600">
                Hollow rings mark groups under {minGroupSize}.{" "}
                {map.needEnabled ? "Reach and Gap are" : "Reach is"} withheld
                for these groups.
            </p>
        </div>
    );
}
