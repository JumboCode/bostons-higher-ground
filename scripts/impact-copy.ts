// Every piece of English text on the public impact pages, for translators and
// for tests/impact-i18n.test.ts, which checks each language covers all of it.

import { readdirSync, readFileSync } from "node:fs";

import { formatChange } from "../src/lib/impact/change";
import {
    AREA_SHORT_LABELS,
    LIFE_STAGE_LABELS,
    PLACE_LABELS,
} from "../src/lib/impact/format";
import { numberKey } from "../src/lib/impact/i18n/translate";
import { MAP_MODES } from "../src/lib/impact/mapLayers";
import {
    AREA_CONFIGS,
    IMPACT_METRICS,
    LAYER_META,
} from "../src/lib/impact/metrics";
import { PUBLIC_SNAPSHOT } from "../src/lib/impact/publicBaselines";
import { SOURCE_KIND_LABELS } from "../src/lib/impact/sources";

const root = new URL("../src/", import.meta.url);

/** t("...") literals in the page's own components. */
function literals(): string[] {
    const files = [
        ...readdirSync(new URL("app/impact/components/", root)).map(
            (f) => `app/impact/components/${f}`
        ),
        "app/impact/sources/page.tsx",
        "components/ImpactMap.tsx",
        "lib/impact/mapLayers.ts",
    ];
    return files.flatMap((file) =>
        [
            ...readFileSync(new URL(file, root), "utf8").matchAll(
                /\bt\(\s*("(?:[^"\\]|\\.)*")/g
            ),
        ].map((m) => JSON.parse(m[1]) as string)
    );
}

/** Text passed to t() through a variable, mostly labels built on the server. */
const COMPUTED = [
    "high", "low", "medium", "n/a",
    "since the previous year", "vs 2025", "vs same date 2025",
    "Program days per month",
    "5-year estimate, not compared year over year",
    "Needs definition", "Hidden for privacy (small group)", "Not published yet",
    "Measure", "Source", "Type", "Updated", "Year shows", "Status",
    "That year only", "Through that year",
    "Boston Public Schools (district)", "Boston (citywide)",
    "Roxbury, Dorchester & Mattapan", "Massachusetts (statewide)",
    "All students on file (undated)", "BHG students on file (undated)",
    "BHG students on file", "Families served through 2026 (cumulative)",
    "Salesforce, 2026 to date", "Salesforce, all years to date",
    "MA 2019, pre-pandemic (52%)",
    "Other", "Not recorded", "Smaller groups combined",
    formatChange({ change: 0, changeUnit: "pts" }),
    formatChange({ change: 0, changeUnit: "%" }),
    formatChange({ change: 5, changeUnit: "pts" }),
    formatChange({ change: -0.6, changeUnit: "pts" }),
];

/** Proper names, the same in every language. */
const UNTRANSLATED = new Set([
    "Roxbury", "Dorchester", "Mattapan", "Massachusetts", "MA", "Salesforce",
    ...PUBLIC_LABELS().filter((l) => /^(MCAS|McKinney-Vento) /.test(l)),
    // Public datasets keep the title the reader will see after following the link.
    ...IMPACT_METRICS.filter((m) => m.source.kind === "public").map(
        (m) => m.source.name
    ),
]);

function PUBLIC_LABELS(): string[] {
    return Object.values(PUBLIC_SNAPSHOT.series).flatMap((s) =>
        s.points.map((p) => p.label)
    );
}

/** Sorted, unique message keys. Text with years or counts is listed once, with #. */
export function impactCopy(): string[] {
    const all = [
        ...literals(),
        ...COMPUTED,
        ...PUBLIC_LABELS(),
        ...Object.values(PLACE_LABELS).flatMap((l) => [l.desktop, l.mobile]),
        ...Object.values(AREA_SHORT_LABELS),
        ...Object.values(LIFE_STAGE_LABELS),
        ...Object.values(SOURCE_KIND_LABELS),
        ...MAP_MODES.map((m) => m.label),
        ...Object.values(LAYER_META).flatMap((l) => [
            l.label, l.mobileTabLabel, l.question,
        ]),
        ...AREA_CONFIGS.flatMap((a) => [
            a.name, a.subtitle, a.networkActivity, a.measuresSummary,
        ]),
        ...IMPACT_METRICS.flatMap((m) => [
            m.role === "kpi" ? "" : m.label,
            m.caption, m.emptyHint ?? "",
            m.source.name, m.source.note ?? "", m.source.cadence,
        ]),
    ].filter((s) => s && !UNTRANSLATED.has(s));
    const dynamic = new Set([...COMPUTED, ...PUBLIC_LABELS()]);
    return [
        ...new Set(
            all.map((s) =>
                dynamic.has(s) && /\d{4}|▲|▼|No change \(/.test(s) ? numberKey(s) : s
            )
        ),
    ].sort();
}
