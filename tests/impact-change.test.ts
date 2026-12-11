import assert from "node:assert/strict";
import test from "node:test";

import {
    changeBlockedReason,
    computeChange,
    formatChange,
} from "../src/lib/impact/change";

const rate = { unit: "%", goodDirection: "up" } as const;
const absence = { unit: "%", goodDirection: "down" } as const;
const count = { unit: "count", goodDirection: "up" } as const;
const pub = (value: number, n?: number) => ({ value, n, publicAggregate: true });

test("rates change in percentage points, counts in percent", () => {
    assert.deepEqual(computeChange(rate, pub(46, 5000), pub(41, 5000)), {
        change: 5,
        changeUnit: "pts",
        changeGood: true,
    });
    const c = computeChange(count, { value: 120, n: 120 }, { value: 100, n: 100 });
    assert.deepEqual(c, { change: 20, changeUnit: "%", changeGood: true });
    assert.equal(formatChange({ change: 5, changeUnit: "pts" }), "▲ 5 pts");
    assert.equal(formatChange({ change: -3, changeUnit: "%" }), "▼ 3%");
    assert.equal(formatChange({ change: 0.6, changeUnit: "pts" }), "▲ 0.6 pts");
});

test("arrow color follows whether the change is good, not its direction", () => {
    // Chronic absenteeism going down is good.
    const down = computeChange(absence, pub(30.8), pub(33));
    assert.equal(down?.change, -2.2);
    assert.equal(down?.changeGood, true);
    const up = computeChange(absence, pub(35), pub(33));
    assert.equal(up?.changeGood, false);
    const neutral = computeChange(
        { unit: "%", goodDirection: "none" },
        pub(40),
        pub(30)
    );
    assert.equal(neutral?.changeGood, null);
});

test("no arrow when either year is missing or suppressed", () => {
    assert.equal(computeChange(rate, pub(40), null), null);
    assert.equal(computeChange(rate, null, pub(40)), null);
    assert.equal(computeChange(rate, { value: null }, pub(40)), null);
    assert.equal(
        changeBlockedReason(count, { value: null, suppressed: true, n: 4 }, { value: 50, n: 50 }),
        "suppressed"
    );
    assert.equal(
        changeBlockedReason(count, { value: 50, n: 50 }, { value: null, suppressed: true, n: 7 }),
        "suppressed"
    );
});

test("overlapping ACS 5-year estimates never get a year-over-year arrow", () => {
    const acs = { unit: "%", goodDirection: "up", estimate: "acs5" } as const;
    assert.equal(changeBlockedReason(acs, pub(35.6), pub(34.1)), "acs5");
    assert.equal(computeChange(acs, pub(35.6), pub(34.1)), null);
});

test("changes need both groups to clear MIN_GROUP_SIZE", () => {
    // A BHG share over 9 families: no arrow even though both values exist.
    assert.equal(
        changeBlockedReason(rate, { value: 60, n: 9 }, { value: 50, n: 40 }),
        "smallGroup"
    );
    assert.equal(
        changeBlockedReason(rate, { value: 60, n: 40 }, { value: 50, n: 9 }),
        "smallGroup"
    );
    // Unknown group size for a non-public rate fails closed.
    assert.equal(
        changeBlockedReason(rate, { value: 60 }, { value: 50 }),
        "smallGroup"
    );
    assert.ok(computeChange(rate, { value: 60, n: 10 }, { value: 50, n: 10 }));
});

test("never a change in a count under 10, nor a difference under 10 (0 included)", () => {
    assert.equal(
        changeBlockedReason(count, { value: 9, n: 9 }, { value: 30, n: 30 }),
        "smallGroup"
    );
    assert.equal(
        changeBlockedReason(count, { value: 30, n: 30 }, { value: 9, n: 9 }),
        "smallGroup"
    );
    // 105 -> 108 families would reveal the 3 families added that year.
    assert.equal(
        changeBlockedReason(count, { value: 108, n: 108 }, { value: 105, n: 105 }),
        "smallDifference"
    );
    assert.ok(computeChange(count, { value: 120, n: 120 }, { value: 105, n: 105 }));
    // Published counts are rounded: 105 -> 105 may hide 1-4 families either way.
    assert.equal(
        changeBlockedReason(count, { value: 105, n: 105 }, { value: 105, n: 105 }),
        "smallDifference"
    );
});
