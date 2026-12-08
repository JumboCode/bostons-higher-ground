// Unified sample-data gate for /impact.
// Sample values are labeled with `◊` in development/preview and must NEVER
// reach production. Both the legacy map need metric (need.ts) and the new
// Village Promise dashboard payload (metrics.ts) use this rule.

import type { MetricValue, RawImpactDashboardPayload } from "./metrics";

declare const SAMPLE_GATED: unique symbol;

/**
 * Complete server-computed payload handed from `src/app/impact/page.tsx` to
 * client dashboard components. Can only be constructed via `gateDashboardPayload`
 * (type-only brand; no runtime symbol is attached so RSC serialization stays plain JSON).
 */
export type ImpactDashboardPayload = RawImpactDashboardPayload & {
    /** True if any surviving figure (promise, metric, dosage, or map) is sample data. */
    readonly hasSampleData: boolean;
    readonly [SAMPLE_GATED]: true;
};

export type DeployEnv = {
    VERCEL_ENV?: string;
    NODE_ENV?: string;
};

/**
 * True when running in production.
 * Off Vercel (no VERCEL_ENV), a production build counts as production.
 */
export function isProductionEnv(env: DeployEnv = process.env): boolean {
    const deployment =
        env.VERCEL_ENV ??
        (env.NODE_ENV === "production" ? "production" : "development");
    return deployment === "production";
}

/** Drop a sample-flagged object in production; pass real or non-prod values through. */
export function gateSample<T extends { sample: boolean }>(
    value: T | null | undefined,
    env: DeployEnv = process.env
): T | null {
    if (!value) return null;
    return value.sample && isProductionEnv(env) ? null : value;
}

/** Drop every `sample: true` metric value in production. */
export function gateMetricValues(
    values: Record<string, MetricValue>,
    env: DeployEnv = process.env
): Record<string, MetricValue> {
    if (!isProductionEnv(env)) return { ...values };

    const out: Record<string, MetricValue> = {};
    for (const [id, value] of Object.entries(values)) {
        if (!value.sample) out[id] = value;
    }
    return out;
}

/**
 * Apply the production sample gate across an entire dashboard payload and
 * compute `hasSampleData` from the surviving fields.
 */
export function gateDashboardPayload(
    payload: RawImpactDashboardPayload,
    env: DeployEnv = process.env
): ImpactDashboardPayload {
    const prod = isProductionEnv(env);
    const promise = gateSample(payload.promise, env);
    const values = gateMetricValues(payload.values, env);
    const dosage = gateSample(payload.dosage, env);
    const mapData = prod
        ? payload.mapData.filter((d) => !d.sample)
        : [...payload.mapData];

    const hasSampleData =
        Boolean(promise?.sample) ||
        Object.values(values).some((v) => v.sample) ||
        Boolean(dosage?.sample) ||
        mapData.some((d) => d.sample);

    return {
        ...payload,
        promise,
        values,
        dosage,
        mapData,
        hasSampleData,
    } as ImpactDashboardPayload;
}
