# /impact real data, year filter and change over time — #129

Builds on the dashboard registry from #127 (`src/lib/impact/metrics.ts`,
`sampleGate.ts`, URL state `?area=&place=&year=`). Components did not change
shape: `src/app/impact/page.tsx` now builds the payload with
`buildImpactDashboardPayload` (`src/lib/impact/realData.ts`) instead of
`buildSampleDashboardPayload`, then gates it as before.

## Where each number comes from

Every registry metric carries `source` (name, link, type, BHG cadence),
`aggregation` and `goodDirection` (`src/lib/impact/measurements.ts`, merged into
`IMPACT_METRICS`). The **Sources** page (`/impact/sources`, linked under the
dashboard) lists them. Cadence wording is BHG's: monthly / quarterly / twice yearly /
annually / every 3–5 years.

| Area | Metric | Source | Geography |
|---|---|---|---|
| Learning | Baseline: MCAS grades 3–8 ELA meeting/exceeding; reading and math rows | DESE MCAS (E2C `i9w6-niyt`) | Boston district; statewide for Massachusetts |
| Learning | Attendance row (share not chronically absent), chronic absenteeism | DESE attendance (`ak6h-9k7x`), end of year | Boston district / state |
| Learning | Graduation (4-year cohort) | DESE (`n2xa-p822`) | Boston district / state |
| Learning | College enrollment by March after graduation | DESE (`kgrx-cg4a`) | Boston district / state |
| Learning | Reach: BHG students; attendance row network bar (share with ADA ≥ 90%) | Existing education tables | BHG students by city/ZIP |
| Housing | Baseline: owner-occupied share | ACS 2019–2023 5-year via Boston Planning Dept. neighborhood estimates | Roxbury, Dorchester, Mattapan |
| Housing | Reach (families served), share housed, families housed (year / to date), students in housed families, schools served, source of housing | Salesforce housing records | BHG families by city/ZIP |
| Housing | Homeless students | DESE McKinney-Vento program data | Statewide only |
| Economic | Households under $25K, poverty rate | ACS 5-year (as above) | Focus neighborhoods |
| Health | Uninsured | ACS 5-year (as above) | Focus neighborhoods |
| Workforce | Unemployment rate (annual average), bachelor's degree or higher | MA DER / BLS LAUS; ACS 5-year | Boston city; focus neighborhoods |

Not loaded yet (shown as missing with a hint, never invented): kindergarten
readiness and early literacy (no public DESE district series found), MA Trial
Court evictions (dashboard only), BPHC / MA DPH / CDC PLACES health measures,
labor force participation, all HG survey measures (status `needsDefinition`:
emergency savings, basic expenses, wellbeing, social connection), dosage and
12–24 month follow-up measures.

Still sample, gated out of production by `gateDashboardPayload`: the Village
Promise count, the learning dosage chart, SAYO (3.95/4) and belonging reach.

### Public data snapshot

`src/lib/impact/data/public-baselines.json` is a checked-in, versioned
snapshot. Refresh it after a source's annual release:

```sh
node --import tsx scripts/refresh-public-baselines.ts
```

Review the diff, bump `SNAPSHOT_VERSION` if the shape changes, and commit.
Every point keeps its own `year` and `label` (e.g. "MCAS 2026", "Class of
2025"). DESE school years are keyed by the spring they end in (2026 = 2025–26).

## Year filter

- `TIMEFRAMES` is gone. The dropdown offers years from the area's earliest
  year (2018 housing, 2020 learning, else the first published year) to the
  current year, and never a year with no data for that area.
- Default: the current reporting year (Boston date). When a public source has
  not published the selected year, its latest year is shown and labeled.
- **Calendar vs. fiscal year is an open question for BHG.** `YEAR_BASIS` in
  `src/lib/impact/years.ts` is `"calendar"`; set it to `"fiscal"`
  (`FISCAL_YEAR_START_MONTH = 7`, July–June) to switch every Salesforce window
  and label.
- Point-in-time vs. cumulative is recorded per metric (`aggregation`). Rates
  (proficiency, attendance, share housed) are that year only. Running totals
  (families served, families housed to date, students housed, schools served)
  are through the end of the year. Map Reach is cumulative through the year.
- Education rows have no dates, so BHG student counts and attendance are the
  same for every year and are labeled "on file (undated)".

## Change arrows

`src/lib/impact/change.ts`: percentage points for rates, percent change for
counts; color by `goodDirection`; no arrow if either year is missing or
suppressed; no arrow for ACS 5-year estimates (labeled with their range);
both years' groups must clear `MIN_GROUP_SIZE`; no change for counts under 10,
and none when the published (rounded) difference is under 10, 0 included (it
could hide or reveal a small group, see "Disclosure control" below).

## Disclosure control

Hiding each count of 1–9 is not enough on its own: published figures can be
subtracted from or combined with one another (a neighborhood from the "all"
total, towns from the statewide total, one year's cumulative count from the
next, shares times a total) to recover a hidden one. Rounding alone doesn't
fix that either: rounded parts next to a rounded total can still pin a hidden
part when the parts sit at the edge of their rounding range. So
`src/lib/impact/networkData.ts`:

- Hides every BHG count under 10, **0 included** ("no data" for 0 but "hidden"
  for 1–9 would tell the two apart), and rounds every other count to the
  nearest 5 (`PUBLIC_ROUNDING`). Exact counts never reach the page.
- Computes every published percent from rounded counts only (shares check
  eligibility on exact counts with `publishablePct`). Breakdown percents are
  of the rounded parts' sum, so they add up to about 100%.
- Withholds the "all" total whenever one of the three focus neighborhoods is
  hidden (`hideIfAnyHidden`).
- Leaves hidden towns off the statewide map (`publishedTowns`): a hidden ring
  would say "at least one family here", which with the rounded statewide
  total could pin the town.
- Publishes the housing-source breakdown for the statewide view only,
  computed over all years through today (the same whatever year is
  selected), and only when the statewide all-time count is published. A
  per-year breakdown next to rounded yearly totals let a hidden yearly step
  be solved for, and breakdowns for several places that add up to one
  another (each neighborhood, "all", statewide) pinned a hidden source.
- Withholds "students housed": a second rounded count of the same families
  narrows a hidden group. Salesforce `student_count` is empty today; decide
  with BHG how to publish it before turning it back on.

`tests/impact-disclosure.test.ts` brute-forces these attacks on the housing
area: for each hidden value 1–9 (and a range of values of anything else the
public can't see), another hidden value must produce an identical public
page. It does not prove the page is safe against every combination; any new
published figure (a new breakdown, a per-town series, a second count of the
same families) should get an attack test first. Not yet covered by an attack
test: the learning area (students on file, attendance share), which uses the
same `safeCount`, `publicPct` and `publishedTowns` rules.

## Decisions to confirm with BHG

- Calendar year (above).
- **Housed = a valid `dateHoused`**, as in `getPublicImpactData()`, because only
  a dated housing can be placed in a year. Status-only "housed" families are not
  counted. Record-based counts exclude the historical baseline that
  `getPublicImpactData()` adds to its headline.
- **"All neighborhoods" = Roxbury + Dorchester + Mattapan** (the #127 query
  contract); **Massachusetts = every BHG family**.
- Village Promise count, dosage, SAYO and the 212-children reach figure stay
  sample until BHG confirms their source.

## Map (heat map in HG colors)

The map panel (`MapPanel.tsx`) draws Alex's geographic `ImpactMap` instead of the
schematic tiles. All three layers (Need, Reach, Gap) use the one HG ramp
`#FBD9E0 → #86203A` with a single Lower ↔ Higher legend; there is no blue need
ramp or bivariate key (issue #128). It is Boston-first (the three focus
neighborhoods, zoomed in; a selected neighborhood zooms further) and switches to
the statewide town map for "Massachusetts" (reach by town only; no town-level
need source yet). Values come from the same payload as the KPIs, so area, place
and year all drive it, and Reach is cumulative through the selected year.
Places with 1–9 families get a hollow berry ring, no color and no number, and
never feed Gap. Layer math lives in `src/lib/impact/mapLayers.ts` (tested).

## Languages

The language dropdown offers English, Spanish, Portuguese and Haitian Creole,
starting from the browser's language (`src/lib/impact/i18n/`). Text is keyed by
its English wording in `messages/<code>.json`; anything missing shows in English.
The three translations are machine drafts and say so on the page. Add a language
to `REVIEWED_LOCALES` once BHG has checked it.

Cape Verdean Creole is listed as "coming soon": no machine translation service
covers it, so it needs a human translator. When `messages/kea.json` is ready, add
it to `messages.ts` and remove `ready: false` in `locales.ts`.

For the wording review and the translators, export every text to a spreadsheet:

```sh
node --import tsx scripts/export-impact-copy.ts impact-copy.csv
```

Changing English text means updating its key in each language file;
`tests/impact-i18n.test.ts` lists what is missing.
