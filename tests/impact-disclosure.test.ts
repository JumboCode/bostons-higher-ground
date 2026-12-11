// Differencing attacks on the public /impact payload (docs/public-impact-data.md).
//
// Hiding each count of 1-9 is not enough on its own: subtracting published
// figures (place vs. total, town vs. statewide, year vs. year, or a share of a
// total) can recover a hidden one. Published BHG counts are therefore rounded
// to PUBLIC_ROUNDING, and 0 is hidden like 1-9.
//
// Each attack below builds the same fixture with every hidden value 0-9 (and
// every value of anything else the public can't see, such as another hidden
// cell or the hidden families' student counts), then renders everything the
// public can see in production (all places, several years). For every hidden
// value 1-9, some world with a *different* hidden value must produce an
// identical public view, so no hidden count is ever pinned down.

import assert from "node:assert/strict";
import test from "node:test";

import {
    PUBLIC_ROUNDING,
    sourceBreakdown,
    type NetworkHousingRow,
} from "../src/lib/impact/networkData";
import { PUBLIC_SNAPSHOT } from "../src/lib/impact/publicBaselines";
import { IMPACT_AREAS, IMPACT_PLACES } from "../src/lib/impact/query";
import { buildImpactDashboardPayload } from "../src/lib/impact/realData";
import { gateDashboardPayload } from "../src/lib/impact/sampleGate";

const PROD = { VERCEL_ENV: "production" };
const TODAY = "2026-12-09";
const YEARS = ["2022", "2023", "2024", "2025", "2026"];

const PLACES = {
    Roxbury: { city: "Boston", zipCode: "02119" },
    Dorchester: { city: "Boston", zipCode: "02124" },
    Mattapan: { city: "Boston", zipCode: "02126" },
    Worcester: { city: "Worcester", zipCode: "01604" },
    Springfield: { city: "Springfield", zipCode: "01103" },
    Lowell: { city: "Lowell", zipCode: "01852" },
    // Not a focus neighborhood: never published on its own.
    JamaicaPlain: { city: "Boston", zipCode: "02130" },
} as const;

let next = 0;
/** n families joining in `joined`, housed in `housed` (or not housed). */
function families(
    n: number,
    where: keyof typeof PLACES,
    joined: number,
    housed: number | null = null,
    studentCount = 2,
    source = "Section 8"
): NetworkHousingRow[] {
    return Array.from({ length: n }, () => ({
        familyId: `D${++next}`,
        intakeDate: `${joined}-03-01`,
        dateHoused: housed === null ? null : `${housed}-06-01`,
        currentStatus: housed === null ? "active" : "housed",
        sourceOfHousing: housed === null ? null : source,
        ...PLACES[where],
        school: null,
        studentCount,
    }));
}

/** Everything the public sees for the housing area, as one string. */
function publicView(
    housing: NetworkHousingRow[],
    years: readonly string[] = YEARS
): string {
    const views = years.flatMap((year) =>
        IMPACT_PLACES.map((place) => {
            const p = gateDashboardPayload(
                buildImpactDashboardPayload(
                    { area: "housing", place, year },
                    {
                        housing,
                        education: { students: [], attendance: [] },
                        snapshot: PUBLIC_SNAPSHOT,
                        today: TODAY,
                    }
                ),
                PROD
            );
            return {
                values: p.values,
                map: p.mapData,
                breakdowns: p.breakdowns,
            };
        })
    );
    return JSON.stringify(views);
}

/**
 * Hidden values 1-9 that the public view pins down: some world (h, x) whose
 * view no world with a different h shares. `x` ranges over whatever else the
 * public can't see. Only worlds whose x is in `targets` are checked (default:
 * all); the rest are alternatives, so an unbounded unknown isn't treated as
 * known just because the enumeration stops.
 */
function pinned(
    build: (hidden: number, x: number) => NetworkHousingRow[],
    xs: readonly number[] = [0],
    {
        targets = xs,
        years = YEARS,
    }: { targets?: readonly number[]; years?: readonly string[] } = {}
): number[] {
    const worlds = Array.from({ length: 10 }, (_, h) =>
        xs.map((x) => ({ h, x, view: publicView(build(h, x), years) }))
    ).flat();
    const out = new Set<number>();
    for (const w of worlds)
        if (
            w.h > 0 &&
            targets.includes(w.x) &&
            !worlds.some((o) => o.h !== w.h && o.view === w.view)
        )
            out.add(w.h);
    return [...out];
}

test("fixture families land in the intended places", () => {
    const p = buildImpactDashboardPayload(
        { area: "housing", place: "all", year: "2024" },
        {
            housing: [
                ...families(20, "Roxbury", 2023),
                ...families(20, "Dorchester", 2023),
                ...families(20, "Mattapan", 2023),
                ...families(20, "JamaicaPlain", 2023),
            ],
            education: null,
            snapshot: PUBLIC_SNAPSHOT,
            today: TODAY,
        }
    );
    for (const hood of ["Roxbury", "Dorchester", "Mattapan"])
        assert.equal(
            p.mapData.find((d) => d.place === hood)?.network,
            20,
            hood
        );
    assert.equal(p.values["housing.reach"].network, 60); // JP is not in "all"
});

test("attack 1: a hidden neighborhood can't be recovered from the 'all' total", () => {
    assert.deepEqual(
        pinned((h) => [
            ...families(20, "Roxbury", 2023),
            ...families(20, "Dorchester", 2023),
            ...families(h, "Mattapan", 2023),
        ]),
        []
    );
});

test("attack 2: a hidden town can't be recovered from the statewide total", () => {
    assert.deepEqual(
        pinned((h) => [
            ...families(30, "Worcester", 2023),
            ...families(h, "Lowell", 2023),
        ]),
        []
    );
});

test("attack 3: a hidden yearly step can't be recovered from cumulative years", () => {
    // Students housed is withheld; the kids sweep (1-3 per hidden family)
    // makes sure this still holds if it is ever published again.
    assert.deepEqual(
        pinned(
            (h, kids) => [
                ...families(20, "Roxbury", 2022, 2023),
                ...families(h, "Roxbury", 2024, 2024, kids),
            ],
            [1, 2, 3]
        ),
        []
    );
});

test("attack 4: a hidden step can't be pinned through a hidden neighbor", () => {
    // Roxbury: 10 housed in 2023 plus h in 2024; Mattapan: m (also hidden) in
    // 2024; Dorchester: none. Before 0 was hidden and "all" was withheld
    // whenever a neighborhood is, Roxbury + Mattapan = "all" pinned h.
    // The statewide view still shows Boston as a whole, which also includes
    // the 20 neighborhoods never published one by one, so the public doesn't
    // know how many families live there. Worlds with o = 0-2 are checked
    // against alternatives with o up to 9. Only 2023-2024 change here.
    const worlds = Array.from({ length: 100 }, (_, i) => i); // i = 10 * o + m
    assert.deepEqual(
        pinned(
            (h, i) => [
                ...families(10, "Roxbury", 2022, 2023),
                ...families(h, "Roxbury", 2024, 2024),
                ...families(i % 10, "Mattapan", 2024, 2024),
                ...families(Math.floor(i / 10), "JamaicaPlain", 2024, 2024),
            ],
            worlds,
            { targets: worlds.filter((i) => i < 30), years: ["2023", "2024"] }
        ),
        []
    );
});

test("attack 5: a hidden town can't be pinned from two visible towns and the total", () => {
    // Worcester 13 and Springfield 13 publish as 15 each and the statewide
    // total 27 as 25. When Lowell was listed as hidden (so at least 1), that
    // pinned Lowell = 1. Hidden towns are now left off the map.
    assert.deepEqual(
        pinned(
            (h) => [
                ...families(13, "Worcester", 2023),
                ...families(13, "Springfield", 2023),
                ...families(h, "Lowell", 2023),
            ],
            [0],
            { years: ["2023", "2024"] }
        ),
        []
    );
});

test("attack 6: housing-source shares can't pin a hidden yearly step", () => {
    // Four sources at 13 (housed 2023), then h more from source A in 2024
    // (a = source A's 2023 count, unknown to the public). A per-year
    // breakdown next to the rounded totals pinned h = 5.
    assert.deepEqual(
        pinned(
            (h, a) => [
                ...families(a, "Roxbury", 2022, 2023, 2, "A"),
                ...families(13, "Roxbury", 2022, 2023, 2, "B"),
                ...families(13, "Roxbury", 2022, 2023, 2, "C"),
                ...families(13, "Roxbury", 2022, 2023, 2, "D"),
                ...families(h, "Roxbury", 2024, 2024, 2, "A"),
            ],
            [9, 10, 11, 12, 13, 14, 15, 16, 17],
            // Check a = 11-15; wider values are alternatives only, so the
            // enumeration's edges aren't treated as known.
            { targets: [11, 12, 13, 14, 15], years: ["2023", "2024"] }
        ),
        []
    );
});

test("attack 7: breakdowns for several places can't pin a hidden source", () => {
    // Found by review: with a breakdown for each neighborhood, "all" and the
    // state, parts that add up across places pinned Mattapan's 1 family from
    // source A (Roxbury 18/5/11, Dorchester 13/17/16, Mattapan 1/11/17).
    // The breakdown is now statewide only. x encodes Mattapan's B and C.
    const bc = (x: number) => [8 + (x % 7), 14 + Math.floor(x / 7)];
    const worlds = Array.from({ length: 49 }, (_, x) => x);
    const interior = worlds.filter((x) => {
        const [b, c] = bc(x);
        return b > 8 && b < 14 && c > 14 && c < 20;
    });
    const hood = (
        where: keyof typeof PLACES,
        a: number,
        b: number,
        c: number
    ) => [
        ...families(a, where, 2024, 2024, 2, "A"),
        ...families(b, where, 2024, 2024, 2, "B"),
        ...families(c, where, 2024, 2024, 2, "C"),
    ];
    assert.deepEqual(
        pinned(
            (h, x) => [
                ...hood("Roxbury", 18, 5, 11),
                ...hood("Dorchester", 13, 17, 16),
                ...hood("Mattapan", h, ...(bc(x) as [number, number])),
            ],
            worlds,
            { targets: interior, years: ["2025"] }
        ),
        []
    );
});

test("the housing-source breakdown doesn't change with the year filter", () => {
    const housing = [
        ...families(20, "Roxbury", 2022, 2023, 2, "A"),
        ...families(15, "Roxbury", 2022, 2023, 2, "B"),
        ...families(12, "Roxbury", 2024, 2024, 2, "A"),
    ];
    const breakdown = (year: string) =>
        buildImpactDashboardPayload(
            { area: "housing", place: "Massachusetts", year },
            {
                housing,
                education: null,
                snapshot: PUBLIC_SNAPSHOT,
                today: TODAY,
            }
        ).breakdowns?.["housing.detail.housing_sources"];
    assert.ok(breakdown("2024")?.length);
    for (const year of ["2023", "2025", "2026"])
        assert.deepEqual(breakdown(year), breakdown("2024"), year);
});

test("shares come from rounded counts, so they can't reveal an exact total", () => {
    // 13 + 10 = 23 and 14 + 10 = 24 both publish as 15 + 10 of 25.
    const of = (a: number, b: number) =>
        sourceBreakdown([
            ...Array<string>(a).fill("Section 8"),
            ...Array<string>(b).fill("Private market"),
        ]);
    assert.deepEqual(of(13, 10), of(14, 10));
    assert.deepEqual(of(13, 10), [
        { label: "Section 8", pct: 60 },
        { label: "Private market", pct: 40 },
    ]);
});

// Metrics built from BHG counts (housing.detail.homeless_students is public
// DESE data and is published as reported).
const BHG_COUNTS = new Set([
    "learning.reach",
    "housing.reach",
    "housing.detail.families_housed_to_date",
    "housing.detail.families_housed_year",
    "housing.detail.students_housed",
    "housing.detail.schools_served",
]);

test("every published BHG count is hidden or a rounded value of at least 10", () => {
    const housing = [
        ...families(23, "Roxbury", 2022, 2023),
        ...families(17, "Dorchester", 2023, 2024),
        ...families(6, "Mattapan", 2024),
        ...families(12, "Worcester", 2023, 2025),
        ...families(3, "Lowell", 2025),
    ];
    for (const area of IMPACT_AREAS)
        for (const place of IMPACT_PLACES)
            for (const year of YEARS) {
                const p = gateDashboardPayload(
                    buildImpactDashboardPayload(
                        { area, place, year },
                        {
                            housing,
                            education: null,
                            snapshot: PUBLIC_SNAPSHOT,
                            today: TODAY,
                        }
                    ),
                    PROD
                );
                const label = `${area}/${place}/${year}`;
                const counts = [
                    ...Object.entries(p.values)
                        .filter(([id]) => BHG_COUNTS.has(id))
                        .map(([id, v]) => [id, v.network] as const),
                    ...p.mapData.map((d) => [d.place, d.network] as const),
                ];
                for (const [id, n] of counts) {
                    if (n == null) continue;
                    assert.ok(
                        n >= 10 && n % PUBLIC_ROUNDING === 0,
                        `${label} ${id} = ${n}`
                    );
                }
            }
});
