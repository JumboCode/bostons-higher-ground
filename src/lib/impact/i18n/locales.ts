// Languages for the public impact pages. Client-safe.
//
// BHG's four languages besides English. Text lives in ./messages/<code>.json,
// keyed by the English wording; anything missing falls back to English.

export const LOCALES = [
    { code: "en", name: "English" },
    { code: "es", name: "Español" },
    { code: "pt", name: "Português" },
    { code: "ht", name: "Kreyòl ayisyen" },
    // No machine translation service covers Cape Verdean Creole, so it needs a
    // human translator. Set `ready` once messages/kea.json is complete.
    { code: "kea", name: "Kabuverdianu", ready: false },
] as const satisfies readonly {
    code: string;
    name: string;
    ready?: boolean;
}[];

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "impact_lang";

/** Languages BHG has checked. Others show a "draft translation" note. */
export const REVIEWED_LOCALES: readonly Locale[] = ["en"];

export const isReady = (l: (typeof LOCALES)[number]): boolean =>
    !("ready" in l) || l.ready;

function readyLocale(code: string | undefined): Locale | null {
    const found = LOCALES.find((l) => l.code === code);
    return found && isReady(found) ? found.code : null;
}

/** The visitor's saved choice, else their browser's preference, else English. */
export function resolveLocale(
    saved: string | undefined,
    acceptLanguage: string | null | undefined
): Locale {
    const chosen = readyLocale(saved);
    if (chosen) return chosen;
    const preferred = (acceptLanguage ?? "")
        .split(",")
        .map((part) => {
            const [tag, ...params] = part.trim().split(";");
            const q = params.find((p) => p.trim().startsWith("q="));
            return {
                code: tag.trim().toLowerCase().split("-")[0],
                q: q ? Number(q.trim().slice(2)) : 1,
            };
        })
        .filter((p) => p.q > 0)
        .sort((a, b) => b.q - a.q);
    for (const { code } of preferred) {
        const match = readyLocale(code);
        if (match) return match;
    }
    return DEFAULT_LOCALE;
}
