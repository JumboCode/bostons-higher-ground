"use client";

import {
    IMPACT_LAYERS,
    LAYER_META,
    type ImpactLayer,
    type LayerAccent,
} from "@/lib/impact/metrics";

import { useT } from "./LanguageProvider";

const TAB_INDICATOR: Record<LayerAccent, string> = {
    pink: "bg-bhg-pink",
    teal: "bg-bhg-teal",
    yellow: "bg-bhg-yellow",
    ink: "bg-bhg-ink",
};

type MobileTabBarProps = {
    activeLayer: ImpactLayer;
    onSelectLayer: (layer: ImpactLayer) => void;
};

export default function MobileTabBar({
    activeLayer,
    onSelectLayer,
}: MobileTabBarProps) {
    const t = useT();
    return (
        <nav
            aria-label={t("Measurement layers")}
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-black/10 bg-white/95 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden"
        >
            {IMPACT_LAYERS.map((layer) => {
                const meta = LAYER_META[layer];
                const active = layer === activeLayer;
                return (
                    <button
                        key={layer}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectLayer(layer)}
                        className="flex cursor-pointer flex-col items-center gap-1.5 px-1 py-0.5 text-center"
                    >
                        <span
                            aria-hidden
                            className={`h-1 w-8 rounded-full transition ${
                                active
                                    ? TAB_INDICATOR[meta.accent]
                                    : "bg-neutral-200"
                            }`}
                        />
                        <span
                            className={`text-[11px] leading-none transition ${
                                active
                                    ? "font-bold text-bhg-ink"
                                    : "font-medium text-neutral-500"
                            }`}
                        >
                            {t(meta.mobileTabLabel)}
                        </span>
                    </button>
                );
            })}
        </nav>
    );
}
