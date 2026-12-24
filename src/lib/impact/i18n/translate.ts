// Translation lookup for the public impact pages. Pure and client-safe.

export type Messages = Readonly<Record<string, string>>;
export type Translate = (
    english: string,
    vars?: Record<string, string | number>
) => string;

const NUMBER = /\d+(?:\.\d+)?/g;

/**
 * Key for text with numbers in it: "MCAS 2026" -> "MCAS #". Server-built
 * labels change every year, so one entry covers them all.
 */
export const numberKey = (text: string) => text.replace(NUMBER, "#");

/** Raw lookup, or undefined when there is no translation. */
export function lookup(messages: Messages, english: string): string | undefined {
    if (Object.hasOwn(messages, english)) return messages[english];
    const key = numberKey(english);
    if (key === english || !Object.hasOwn(messages, key)) return undefined;
    // Numbers go back in the same order as in the English text.
    const numbers = english.match(NUMBER) ?? [];
    let i = 0;
    return messages[key].replace(/#/g, () => numbers[i++] ?? "");
}

/**
 * t("Need {n}", { n: 5 }). Looks the English text up and falls back to it, so
 * a missing translation shows English instead of a blank or a key.
 */
export function createTranslate(messages: Messages): Translate {
    return (english, vars) => {
        const text = lookup(messages, english) ?? english;
        if (!vars) return text;
        return text.replace(/\{(\w+)\}/g, (match, name) =>
            name in vars ? String(vars[name]) : match
        );
    };
}

/** English text, unchanged. */
export const english: Translate = createTranslate({});
