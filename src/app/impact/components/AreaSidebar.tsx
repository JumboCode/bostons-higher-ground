"use client";

import { AREA_CONFIGS } from "@/lib/impact/metrics";
import type { Area } from "@/lib/impact/query";

type AreaSidebarProps = {
    activeArea: Area;
    onSelectArea: (area: Area) => void;
    /** Show the ◊ legend entry only when the page has sample values. */
    hasSampleData: boolean;
};

export default function AreaSidebar({
    activeArea,
    onSelectArea,
    hasSampleData,
}: AreaSidebarProps) {
    return (
        <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:gap-4">
            <nav aria-label="Six impact areas" className="flex flex-col gap-1.5">
                <p className="px-2 pb-1 text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                    Six impact areas
                </p>
                {AREA_CONFIGS.map((area) => {
                    const selected = area.id === activeArea;
                    return (
                        <button
                            key={area.id}
                            type="button"
                            aria-current={selected ? "page" : undefined}
                            onClick={() => onSelectArea(area.id)}
                            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                                selected
                                    ? "bg-bhg-pink text-bhg-ink shadow-xs"
                                    : "text-bhg-ink hover:bg-white/80"
                            }`}
                        >
                            <span
                                aria-hidden
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                                    selected
                                        ? "bg-white text-bhg-ink"
                                        : "border border-black/10 bg-white text-bhg-ink"
                                }`}
                            >
                                {area.badge}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-xs font-bold leading-tight">
                                    {area.name}
                                </span>
                                <span
                                    className={`mt-0.5 block truncate text-[10px] leading-tight ${
                                        selected
                                            ? "text-bhg-ink/80"
                                            : "text-neutral-500"
                                    }`}
                                >
                                    {area.subtitle}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </nav>

            <div className="rounded-2xl border border-black/5 bg-white p-3.5 shadow-xs">
                <p className="text-[10px] font-bold tracking-wider text-neutral-500 uppercase">
                    How to read
                </p>
                <ul className="mt-2.5 space-y-2 text-[11px] text-neutral-700">
                    <li className="flex items-center gap-2">
                        <span
                            aria-hidden
                            className="h-2 w-4 shrink-0 rounded-full bg-bhg-pink"
                        />
                        <span>Community baseline</span>
                    </li>
                    <li className="flex items-center gap-2">
                        <span
                            aria-hidden
                            className="h-2 w-4 shrink-0 rounded-full bg-bhg-teal"
                        />
                        <span>Network participants</span>
                    </li>
                    <li className="flex items-center gap-2">
                        <span
                            aria-hidden
                            className="flex w-4 shrink-0 justify-center"
                        >
                            <span className="h-3.5 w-0.5 rounded-full bg-bhg-ink" />
                        </span>
                        <span>Benchmark</span>
                    </li>
                    {hasSampleData && (
                        <li className="flex items-center gap-2">
                            <span
                                aria-hidden
                                className="w-4 shrink-0 text-center text-xs font-bold text-neutral-600"
                            >
                                ◊
                            </span>
                            <span>Sample value</span>
                        </li>
                    )}
                </ul>
            </div>
        </aside>
    );
}
