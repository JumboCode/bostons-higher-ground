import {
    MIN_GROUP_SIZE,
    type HousingChartRecord,
} from "@/lib/chart-definitions";
import { calendarDate, canonicalFamilies } from "@/lib/family-metrics";
import { MAP_AREAS, type HeatArea, type MapFilters } from "./heatMapShared";
import { publicNeedMetric, sampleMapMetric } from "./need";
import { BOSTON_NEIGHBORHOODS, MA_TOWNS, placeOf } from "./places";

function percentile(value: number, values: number[]) {
    if (values.length === 1) return 50;
    const below = values.filter((v) => v < value).length;
    const tied = values.filter((v) => v === value).length;
    return (100 * (below + (tied - 1) / 2)) / (values.length - 1);
}

type ReachGroup = { families: number; count: number; missing: boolean };

function addFamily(
    groups: Map<string, ReachGroup>,
    place: string,
    count: number | null
) {
    const group = groups.get(place) ?? {
        families: 0,
        count: 0,
        missing: false,
    };
    group.families++;
    if (count === null || !Number.isInteger(count) || count < 0)
        group.missing = true;
    else group.count += count;
    groups.set(place, group);
}

function smallGroup(group?: ReachGroup): HeatArea["small"] {
    if (!group) return null;
    if (group.families < MIN_GROUP_SIZE) return "families";
    if (!group.missing && group.count > 0 && group.count < MIN_GROUP_SIZE)
        return "students";
    return null;
}

export function buildHeatMap(
    rows: HousingChartRecord[],
    filters: MapFilters,
    env: Parameters<typeof publicNeedMetric>[1] = process.env
) {
    const state = filters.place === "Massachusetts";
    const names = state ? MA_TOWNS : BOSTON_NEIGHBORHOODS;
    const metric = publicNeedMetric(
        sampleMapMetric(filters.area, filters.year),
        env
    );
    const unit = MAP_AREAS[filters.area].reach;
    const totals = new Map<string, ReachGroup>();
    const bostonGroups = new Map<string, ReachGroup>();
    const cutoff = filters.year + "-12-31";
    // Cut off episodes before deduplication so later addresses and student counts
    // cannot change an earlier year's map.
    const eligible = unit
        ? rows.filter((row) => {
              const date = calendarDate(row.intakeDate);
              return date !== null && date <= cutoff;
          })
        : [];
    for (const family of canonicalFamilies(eligible)) {
        const { town, neighborhood } = placeOf(family.city, family.zipCode);
        const name = state ? town : neighborhood;
        const count = unit === "students" ? family.studentCount : 1;
        if (state && town === "Boston")
            addFamily(bostonGroups, neighborhood ?? "", count);
        if (name) addFamily(totals, name, count);
    }
    // Withhold the Boston total if subtraction of its neighborhoods could
    // reconstruct a hidden count (including unassigned Boston families).
    const hideBoston = [...bostonGroups.values()].some(
        (group) => group.missing || smallGroup(group) !== null
    );
    const areas: HeatArea[] = names.map((place) => {
        const group = totals.get(place);
        const small = smallGroup(group);
        return {
            place,
            small,
            reach:
                !unit ||
                small ||
                group?.missing ||
                (state && place === "Boston" && hideBoston)
                    ? null
                    : (group?.count ?? 0),
            need: metric?.valueFor(place) ?? null,
            gap: null,
        };
    });
    const comparable = areas.filter((a) => a.need !== null && a.reach !== null);
    const needs = comparable.map((a) => a.need!);
    const reaches = comparable.map((a) => a.reach!);
    for (const a of comparable) {
        a.gap = Math.round(
            percentile(a.need!, needs) - percentile(a.reach!, reaches)
        );
    }
    return { areas, needEnabled: !!metric, sample: metric?.isSample ?? false };
}
