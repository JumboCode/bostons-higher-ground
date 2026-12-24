"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { DEFAULT_LOCALE, type Locale } from "@/lib/impact/i18n/locales";
import {
    createTranslate,
    english,
    type Messages,
    type Translate,
} from "@/lib/impact/i18n/translate";

const LanguageContext = createContext<{ locale: Locale; t: Translate }>({
    locale: DEFAULT_LOCALE,
    t: english,
});

export function LanguageProvider({
    locale,
    messages,
    children,
}: {
    locale: Locale;
    messages: Messages;
    children: ReactNode;
}) {
    const value = useMemo(
        () => ({ locale, t: createTranslate(messages) }),
        [locale, messages]
    );
    return <LanguageContext value={value}>{children}</LanguageContext>;
}

export const useLanguage = () => useContext(LanguageContext);
export const useT = () => useContext(LanguageContext).t;
