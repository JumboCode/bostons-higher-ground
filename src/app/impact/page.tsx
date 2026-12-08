import {
    MIN_GROUP_SIZE,
    type HousingChartRecord,
} from "@/lib/chart-definitions";
import { getAllData } from "@/lib/getAllData";
import { getEducationData } from "@/lib/getEducationData";
import { buildImpactView } from "@/lib/impact/aggregate";
import { buildHeatMap } from "@/lib/impact/heatMap";
import { mapFilters } from "@/lib/impact/heatMapShared";
import { bostonToday } from "@/lib/baseline-calculation";
import ImpactExplorer from "./ImpactExplorer";

export default async function Impact({
    searchParams,
}: {
    searchParams: Promise<{
        area?: string;
        place?: string;
        year?: string;
        town?: string;
        timeframe?: string;
    }>;
}) {
    const query = await searchParams;
    const currentYear = Number(bostonToday().slice(0, 4));
    const filters = mapFilters(query, currentYear);
    const [housing, education] = await Promise.all([
        getAllData() as Promise<HousingChartRecord[]>,
        getEducationData(),
    ]);
    const map = buildHeatMap(housing, filters);
    // The existing stats keep their own reporting periods until the dashboard
    // lands. Scope them to the map selection unless a stats tile was selected.
    const town =
        query.town ?? (filters.place === "all" ? "Boston" : filters.place);
    const stats = buildImpactView(
        housing,
        education,
        { town, timeframe: query.timeframe },
        null
    );
    return (
        <main className="min-h-screen bg-[#f7f5f3] p-4 md:p-8">
            <h1 className="mb-6 text-center text-4xl font-bold text-bhg-gray-300">
                Our Impact
            </h1>
            <ImpactExplorer
                filters={filters}
                currentYear={currentYear}
                map={map}
                minGroupSize={MIN_GROUP_SIZE}
                sections={stats.sections}
                statsPlace={stats.place}
                timeframe={stats.timeframe}
            />
        </main>
    );
}
