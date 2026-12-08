import assert from "node:assert/strict";
import test from "node:test";
import type { HousingChartRecord } from "../src/lib/chart-definitions";
import { buildHeatMap } from "../src/lib/impact/heatMap";
import {
    mapFilters,
    MAP_AREAS,
    type ImpactArea,
    type MapFilters,
} from "../src/lib/impact/heatMapShared";

const housing: MapFilters = { area: "housing", place: "all", year: 2018 };
const preview = { NODE_ENV: "test" } as const;
function families(count: number, city: string, year: number, studentCount = 2) {
    return Array.from(
        { length: count },
        (_, id): HousingChartRecord => ({
            id,
            familyId: [city, year, id].join("/"),
            intakeDate: year + "-12-31",
            dateHoused: null,
            city,
            zipCode: null,
            studentCount,
            currentStatus: null,
            sourceOfHousing: null,
            school: null,
            schoolId: null,
        })
    );
}
function place(rows: HousingChartRecord[], filters: MapFilters, name: string) {
    return buildHeatMap(rows, filters, preview).areas.find(
        (a) => a.place === name
    )!;
}
test("Reach counts distinct families through the selected calendar year, using addresses and student counts available then", () => {
    const early = families(10, "Roxbury", 2017);
    const move = { ...early[0], city: "Mattapan", intakeDate: "2019-01-01" };
    const rows = [
        ...early,
        ...families(2, "Roxbury", 2018),
        ...families(4, "Roxbury", 2026),
        move,
        early[0],
        { ...early[0], familyId: "undated", intakeDate: null },
    ];
    assert.equal(place(rows, housing, "Roxbury").reach, 12);
    assert.equal(place(rows, { ...housing, year: 2026 }, "Roxbury").reach, 15);
    assert.equal(
        place(rows, { ...housing, area: "learning" }, "Roxbury").reach,
        24
    );
});
test("Reach suppresses neighborhoods independently even when Boston clears the threshold", () => {
    const rows = [
        ...families(9, "Mattapan", 2018),
        ...families(10, "Roxbury", 2018),
    ];
    for (const area of ["housing", "learning"] as const) {
        const suppressed = place(rows, { ...housing, area }, "Mattapan");
        assert.equal(suppressed.small, "families");
        assert.equal(suppressed.reach, null);
        assert.equal(
            place(rows, { ...housing, area, place: "Massachusetts" }, "Boston")
                .reach,
            null
        );
    }
    assert.equal(place(rows, housing, "Roxbury").reach, 10);
    const students = families(10, "Roxbury", 2018, 0);
    students[0].studentCount = 9;
    assert.equal(
        place(students, { ...housing, area: "learning" }, "Roxbury").small,
        "students"
    );
});
test("Gap and all published ranks are independent of counts below the neighborhood threshold", () => {
    const visible = families(10, "Roxbury", 2018);
    const model = (small: number) =>
        buildHeatMap(
            [...visible, ...families(small, "Mattapan", 2018)],
            housing,
            preview
        );
    const result = model(1);
    assert.deepEqual(result, model(9));
    assert.equal(result.areas.find((a) => a.place === "Mattapan")?.gap, null);
    assert.equal(
        typeof result.areas.find((a) => a.place === "Roxbury")?.gap,
        "number"
    );
});
test("URL defaults, annual sample metrics, and production gate apply to every map area", () => {
    assert.deepEqual(
        mapFilters(
            { place: "unknown", area: "constructor", year: "invalid" },
            2026
        ),
        { area: "learning", place: "all", year: 2026 }
    );
    assert.deepEqual(
        mapFilters(
            { place: "Massachusetts", area: "housing", year: "2018" },
            2026
        ),
        { ...housing, place: "Massachusetts" }
    );
    for (const area of Object.keys(MAP_AREAS) as ImpactArea[]) {
        const filters = { ...housing, area };
        const prod = buildHeatMap([], filters, { NODE_ENV: "production" });
        assert.equal(prod.needEnabled, false);
        assert.ok(prod.areas.every((a) => a.need === null && a.gap === null));
        const sample = buildHeatMap([], filters, preview);
        assert.equal(sample.sample, true);
        assert.notDeepEqual(
            sample.areas,
            buildHeatMap([], { ...filters, year: 2019 }, preview).areas
        );
    }
});
