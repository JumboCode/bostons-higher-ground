import assert from "node:assert/strict";
import test from "node:test";

import {
    reportingYearOf,
    yearLabel,
    yearRange,
    yearsBetween,
    YEAR_BASIS,
} from "../src/lib/impact/years";

test("calendar year is the default until BHG confirms (#129 open question)", () => {
    assert.equal(YEAR_BASIS, "calendar");
    assert.deepEqual(yearRange(2024), { start: "2024-01-01", end: "2024-12-31" });
    assert.equal(reportingYearOf("2024-12-31"), 2024);
    assert.equal(yearLabel(2026), "2026");
});

test("the fiscal-year switch runs July through June", () => {
    assert.deepEqual(yearRange(2026, "fiscal"), {
        start: "2025-07-01",
        end: "2026-06-30",
    });
    assert.equal(reportingYearOf("2025-07-01", "fiscal"), 2026);
    assert.equal(reportingYearOf("2026-06-30", "fiscal"), 2026);
    assert.equal(yearLabel(2026, "fiscal"), "FY2026");
});

test("year options run newest first", () => {
    assert.deepEqual(yearsBetween(2024, 2026), ["2026", "2025", "2024"]);
});
