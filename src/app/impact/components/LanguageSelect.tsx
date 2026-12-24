"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import {
    isReady,
    LOCALE_COOKIE,
    LOCALES,
    REVIEWED_LOCALES,
} from "@/lib/impact/i18n/locales";

import { useLanguage } from "./LanguageProvider";

const ONE_YEAR = 60 * 60 * 24 * 365;

export default function LanguageSelect() {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const { locale, t } = useLanguage();

    const choose = (code: string) => {
        document.cookie = `${LOCALE_COOKIE}=${code}; path=/impact; max-age=${ONE_YEAR}; samesite=lax`;
        startTransition(() => router.refresh());
    };

    return (
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            {!REVIEWED_LOCALES.includes(locale) && (
                <p className="text-[11px] text-neutral-600">
                    {t("Draft translation, not yet reviewed")}
                </p>
            )}
            <label
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 shadow-xs transition hover:border-bhg-pink/50 focus-within:ring-2 focus-within:ring-bhg-pink ${
                    isPending ? "opacity-60" : ""
                }`}
            >
                <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="size-3.5 fill-none stroke-bhg-ink stroke-2"
                >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
                </svg>
                <span className="sr-only">{t("Language")}</span>
                <select
                    value={locale}
                    onChange={(e) => choose(e.currentTarget.value)}
                    className="w-28 cursor-pointer bg-transparent text-xs font-semibold text-bhg-ink focus:outline-none"
                >
                    {LOCALES.map((l) => (
                        <option
                            key={l.code}
                            value={l.code}
                            lang={l.code}
                            disabled={!isReady(l)}
                        >
                            {isReady(l) ? l.name : `${l.name} (${t("coming soon")})`}
                        </option>
                    ))}
                </select>
            </label>
        </div>
    );
}
