"use client";

import type { AreaConfig, DosageSeries } from "@/lib/impact/metrics";

const BAR_COLORS = [
    "bg-bhg-teal-light",
    "bg-bhg-teal",
    "bg-bhg-teal-dark",
] as const;

type DosageChartProps = {
    areaConfig: AreaConfig;
    dosage: DosageSeries | null;
};

export default function DosageChart({ areaConfig, dosage }: DosageChartProps) {
    const hasBars =
        dosage != null && dosage.buckets.some((b) => b.outcomePct != null);

    return (
        <section
            aria-label="More services, better outcomes"
            className="flex flex-col rounded-2xl border border-black/5 bg-white p-4 shadow-xs"
        >
            <div>
                <h2 className="text-sm font-extrabold tracking-tight text-bhg-ink">
                    More services, better outcomes
                </h2>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                    {dosage?.metricLabel ?? "Program days per month"}
                </p>
            </div>

            {!hasBars || !dosage ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-black/10 bg-bhg-canvas/60 px-4 py-10 text-center">
                    <p className="text-xs font-semibold text-bhg-ink">
                        No dosage breakdown yet
                    </p>
                    <p className="mt-1 max-w-xs text-[11px] text-neutral-500">
                        Service-intensity outcomes for {areaConfig.name} will
                        appear here once dosage tracking is connected.
                    </p>
                </div>
            ) : (
                <div className="mt-5 flex flex-1 flex-col justify-between">
                    <div className="grid grid-cols-3 items-end gap-3 px-1">
                        {dosage.buckets.map((bucket, idx) => {
                            const pct =
                                bucket.outcomePct != null
                                    ? Math.max(
                                          0,
                                          Math.min(100, bucket.outcomePct)
                                      )
                                    : null;
                            const color =
                                BAR_COLORS[idx] ?? "bg-bhg-teal-dark";

                            return (
                                <div
                                    key={bucket.bucket}
                                    className="flex flex-col items-center"
                                >
                                    <div className="flex h-44 w-full flex-col items-center justify-end">
                                        <span className="mb-1.5 text-xs font-extrabold text-bhg-ink tabular-nums">
                                            {pct != null
                                                ? `${Math.round(pct)}%`
                                                : "—"}
                                        </span>
                                        <div
                                            role="img"
                                            aria-label={`${bucket.label} days per month: ${pct ?? "unavailable"}% meeting outcome goal`}
                                            className={`w-full rounded-t-xl transition-all ${color}`}
                                            style={{
                                                height:
                                                    pct != null
                                                        ? `${Math.max(8, pct)}%`
                                                        : "0%",
                                            }}
                                        />
                                    </div>
                                    <p className="mt-2.5 text-xs font-bold text-bhg-ink tabular-nums">
                                        {bucket.label}
                                    </p>
                                    <p className="text-center text-[10px] leading-tight text-neutral-500 tabular-nums">
                                        {bucket.networkSharePct != null
                                            ? `${Math.round(bucket.networkSharePct)}% of network`
                                            : "—"}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-5">
                        {dosage.deltaPoints != null && (
                            <div className="rounded-xl bg-bhg-yellow px-3.5 py-2.5 text-xs leading-snug font-bold text-bhg-ink">
                                {dosage.deltaPoints >= 0 ? "+" : ""}
                                {dosage.deltaPoints} points from low to high
                                dosage. More services lead to better outcomes.
                            </div>
                        )}
                        <p className="mt-2.5 text-[10px] leading-relaxed text-neutral-500">
                            {dosage.sample ? "◊ Sample values. " : ""}
                            Bars show participants meeting the outcome goal.
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
}
