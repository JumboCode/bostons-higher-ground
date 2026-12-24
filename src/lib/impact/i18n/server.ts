import "server-only";

import { cookies, headers } from "next/headers";

import { LOCALE_COOKIE, resolveLocale, type Locale } from "./locales";
import { loadMessages } from "./messages";
import type { Messages } from "./translate";

/** Language and text for this request; only that language reaches the browser. */
export async function getRequestMessages(): Promise<{
    locale: Locale;
    messages: Messages;
}> {
    const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
    const locale = resolveLocale(
        cookieStore.get(LOCALE_COOKIE)?.value,
        headerStore.get("accept-language")
    );
    return { locale, messages: loadMessages(locale) };
}
