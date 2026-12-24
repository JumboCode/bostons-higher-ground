import test from "node:test";
import assert from "node:assert/strict";

import { impactCopy } from "../scripts/impact-copy";
import {
    isReady,
    LOCALES,
    resolveLocale,
} from "../src/lib/impact/i18n/locales";
import { loadMessages } from "../src/lib/impact/i18n/messages";
import { createTranslate } from "../src/lib/impact/i18n/translate";
import { backToDashboardHref, sourcesHref } from "../src/lib/impact/query";

const placeholders = (s: string) => (s.match(/\{\w+\}|#/g) ?? []).sort();

for (const { code } of LOCALES.filter((l) => l.code !== "en" && isReady(l)))
    test(`${code} covers all the page text, with every placeholder`, () => {
        const messages = loadMessages(code);
        const copy = impactCopy();
        assert.deepEqual(copy.filter((en) => !messages[en]), [], "missing");
        assert.deepEqual(
            Object.keys(messages).filter((en) => !copy.includes(en)),
            [],
            "no longer on the page"
        );
        for (const [en, text] of Object.entries(messages))
            assert.deepEqual(placeholders(text), placeholders(en), en);
    });

test("translate falls back to English and keeps numbers", () => {
    const t = createTranslate(loadMessages("es"));
    assert.equal(t("MCAS 2026"), "MCAS 2026");
    assert.equal(t("Attendance 2025–26"), "Asistencia 2025–26");
    assert.equal(t("▼ 0.6 pts"), "▼ 0.6 pts");
    assert.equal(t("MA 2019, pre-pandemic (52%)"), "MA 2019, antes de la pandemia (52%)");
    assert.equal(t("Need {n}%", { n: 29 }), "Necesidad 29%");
    assert.equal(t("Some new text {n}", { n: 1 }), "Some new text 1");
    assert.equal(t("constructor"), "constructor");
});

test("language: saved choice, then browser preference, then English", () => {
    assert.equal(resolveLocale("ht", "es"), "ht");
    assert.equal(resolveLocale(undefined, "fr;q=0.9, pt-BR;q=0.8, en;q=0.5"), "pt");
    assert.equal(resolveLocale(undefined, "en-US,en;q=0.9,es;q=0.8"), "en");
    assert.equal(resolveLocale("nonsense", null), "en");
    // Not translated yet, so never chosen for anyone.
    assert.equal(resolveLocale("kea", "kea, es;q=0.5"), "es");
});

test("the sources page keeps the dashboard's filters for the way back", () => {
    const query = { area: "housing", place: "Roxbury", year: "2024" } as const;
    const href = sourcesHref(query, "2026");
    assert.equal(href, "/impact/sources?area=housing&place=Roxbury&year=2024");
    assert.equal(backToDashboardHref(query), "/impact?area=housing&place=Roxbury&year=2024");
    // The static default year must survive once a later year is the default.
    assert.equal(backToDashboardHref({ year: "2026" }), "/impact?year=2026");
    assert.equal(backToDashboardHref({ year: "//evil" }), "/impact");
    assert.equal(sourcesHref({ ...query, area: "learning", place: "all", year: "2026" }), "/impact/sources");
});
