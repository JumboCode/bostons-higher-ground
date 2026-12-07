export const FOCUS = ["Roxbury", "Dorchester", "Mattapan"];
export const MAP_PLACES = ["all", ...FOCUS, "Massachusetts"];
export const MAP_AREAS = {
    learning: {
        label: "Learning & Education",
        need: "Students below the reading standard",
        reach: "students",
    },
    housing: {
        label: "Housing & Stability",
        need: "Rent-burdened households",
        reach: "families",
    },
    economic: {
        label: "Economic Stability",
        need: "Residents living in poverty",
        reach: null,
    },
    health: {
        label: "Health & Wellness",
        need: "Residents without health insurance",
        reach: null,
    },
    workforce: {
        label: "Workforce & Mobility",
        need: "Unemployment rate",
        reach: null,
    },
    belonging: {
        label: "Belonging & Leadership",
        need: "Community need index",
        reach: null,
    },
} as const;
export type ImpactArea = keyof typeof MAP_AREAS;
export type MapFilters = { area: ImpactArea; place: string; year: number };
export type HeatArea = {
    place: string;
    need: number | null;
    reach: number | null;
    gap: number | null;
    small: "families" | "students" | null;
};
export const GAP_DESCRIPTION =
    "Gap is Need percentile minus Reach percentile among places on this map with both figures available. A higher gap means greater relative need and lower relative reach.";
export function mapFilters(
    query: { area?: string; place?: string; year?: string },
    currentYear: number
): MapFilters {
    const year = Number(query.year);
    return {
        area:
            query.area && Object.hasOwn(MAP_AREAS, query.area)
                ? (query.area as ImpactArea)
                : "learning",
        place: MAP_PLACES.includes(query.place ?? "") ? query.place! : "all",
        year:
            Number.isInteger(year) && year >= 2018 && year <= currentYear
                ? year
                : currentYear,
    };
}
