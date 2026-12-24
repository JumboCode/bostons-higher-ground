// Writes the impact pages' text to a spreadsheet for BHG's wording review and
// for translators (one row per text, one column per language):
//
//   node --import tsx scripts/export-impact-copy.ts <output.csv>
//
// "#" stands for a number and {area}, {n}... for text filled in by the page;
// translations must keep them.

import { writeFileSync } from "node:fs";

import { LOCALES } from "../src/lib/impact/i18n/locales";
import { loadMessages } from "../src/lib/impact/i18n/messages";
import { impactCopy } from "./impact-copy";

const out = process.argv[2];
if (!out) throw new Error("Usage: export-impact-copy.ts <output.csv>");

const cell = (s: string) => `"${s.replaceAll('"', '""')}"`;
const languages = LOCALES.filter((l) => l.code !== "en");
const rows = [
    ["English", "New English wording (if any)", ...languages.map((l) => l.name)],
    ...impactCopy().map((en) => [
        en,
        "",
        ...languages.map((l) => loadMessages(l.code)[en] ?? ""),
    ]),
];
// The byte-order mark makes Excel read the accents correctly.
writeFileSync(out, "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"));
console.log(`wrote ${rows.length - 1} texts to ${out}`);
