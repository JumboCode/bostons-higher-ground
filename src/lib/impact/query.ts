// Shared URL query contract for /impact (agreed across the dashboard rebuild,
// #128 map, and #129 real data/years/comparisons).
// Client-safe: no geo, d3, or server-only imports.
//
// Canonical shape:
//   /impact?area=learning|housing|economic|health|workforce|belonging
//          &place=all|Roxbury|Dorchester|Mattapan|Massachusetts
//          &year=2026
//
// Defaults (learning, all, DEFAULT_YEAR) are omitted from generated URLs.
// Legacy params (?town=, ?timeframe=, ?layer=) are ignored and fall back to defaults.

export const IMPACT_AREAS = [
    "learning",
    "housing",
    "economic",
    "health",
    "workforce",
    "belonging",
] as const;

export type Area = (typeof IMPACT_AREAS)[number];

/** BHG's three core Boston focus neighborhoods. */
export const FOCUS_NEIGHBORHOODS = [
    "Roxbury",
    "Dorchester",
    "Mattapan",
] as const;

/**
 * Place filter values in display order (Massachusetts last so the page stays
 * Boston-centric).
 *
 * Semantic contract with #128 and #129:
 * - `"all"` means all three BHG focus neighborhoods combined
 *   (Roxbury + Dorchester + Mattapan), NOT statewide Massachusetts.
 * - `"Massachusetts"` is the statewide view.
 */
export const IMPACT_PLACES = [
    "all",
    "Roxbury",
    "Dorchester",
    "Mattapan",
    "Massachusetts",
] as const;

export type PlaceFilter = (typeof IMPACT_PLACES)[number];

/**
 * Available reporting years for the Year dropdown.
 * #129 extends this list (or passes dynamic years into parseImpactQuery) when
 * multi-year datasets are wired up.
 */
export const AVAILABLE_YEARS: readonly string[] = ["2026"];

/**
 * Explicit default year constant (not `new Date().getFullYear()`) so SSR,
 * client hydration, and unit tests stay deterministic across calendar rollovers.
 */
export const DEFAULT_YEAR = "2026";
export const DEFAULT_AREA: Area = "learning";
export const DEFAULT_PLACE: PlaceFilter = "all";

export type ImpactDashboardQuery = {
    area: Area;
    place: PlaceFilter;
    year: string;
};

export const DEFAULT_IMPACT_QUERY: ImpactDashboardQuery = {
    area: DEFAULT_AREA,
    place: DEFAULT_PLACE,
    year: DEFAULT_YEAR,
};

export type RawImpactSearchParams = {
    area?: string | string[];
    place?: string | string[];
    year?: string | string[];
};

const AREA_BY_KEY = new Map<string, Area>(
    IMPACT_AREAS.map((a) => [a.toLowerCase(), a])
);

const PLACE_BY_KEY = new Map<string, PlaceFilter>(
    IMPACT_PLACES.map((p) => [p.toLowerCase(), p])
);

function firstParam(value: string | string[] | undefined): string | undefined {
    const raw = Array.isArray(value) ? value[0] : value;
    return raw?.trim();
}

/**
 * Parse and validate untrusted URL searchParams into a canonical query.
 * Unknown or legacy params safely fall back to defaults.
 */
export function parseImpactQuery(
    raw: RawImpactSearchParams,
    options?: { availableYears?: readonly string[]; defaultYear?: string }
): ImpactDashboardQuery {
    const availableYears = options?.availableYears ?? AVAILABLE_YEARS;
    const defaultYear = options?.defaultYear ?? DEFAULT_YEAR;

    const rawArea = firstParam(raw.area)?.toLowerCase();
    const area = (rawArea && AREA_BY_KEY.get(rawArea)) || DEFAULT_AREA;

    const rawPlace = firstParam(raw.place)?.toLowerCase();
    const place = (rawPlace && PLACE_BY_KEY.get(rawPlace)) || DEFAULT_PLACE;

    const rawYear = firstParam(raw.year);
    const year =
        rawYear && availableYears.includes(rawYear) ? rawYear : defaultYear;

    return { area, place, year };
}

/**
 * Build a canonical `/impact` URL from a partial update and the current query.
 * Default values (learning, all, defaultYear) are stripped so the URL stays clean.
 */
export function impactDashboardHref(
    patch: Partial<ImpactDashboardQuery>,
    current: ImpactDashboardQuery = DEFAULT_IMPACT_QUERY,
    defaultYear: string = DEFAULT_YEAR
): string {
    const next: ImpactDashboardQuery = {
        area: patch.area ?? current.area,
        place: patch.place ?? current.place,
        year: patch.year ?? current.year,
    };

    const params = new URLSearchParams();
    if (next.area !== DEFAULT_AREA) params.set("area", next.area);
    if (next.place !== DEFAULT_PLACE) params.set("place", next.place);
    if (next.year !== defaultYear) params.set("year", next.year);

    const qs = params.toString();
    return qs ? `/impact?${qs}` : "/impact";
}

/** Sources page link that remembers the dashboard's filters. */
export function sourcesHref(
    query: ImpactDashboardQuery,
    defaultYear: string = DEFAULT_YEAR
): string {
    return impactDashboardHref({}, query, defaultYear).replace(
        "/impact",
        "/impact/sources"
    );
}

/**
 * Dashboard link for the sources page's "back" link, from its own (untrusted)
 * params. The sources page doesn't load data, so any four-digit year is passed
 * on and the dashboard checks it.
 */
export function backToDashboardHref(raw: RawImpactSearchParams): string {
    const year = firstParam(raw.year);
    const query = parseImpactQuery(raw, {
        availableYears: year && /^\d{4}$/.test(year) ? [year] : [],
        defaultYear: "",
    });
    return impactDashboardHref({}, query, "");
}
