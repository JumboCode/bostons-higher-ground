import type { Locale } from "./locales";
import es from "./messages/es.json";
import ht from "./messages/ht.json";
import pt from "./messages/pt.json";
import type { Messages } from "./translate";

const MESSAGES: Partial<Record<Locale, Messages>> = { es, pt, ht };

export const loadMessages = (locale: Locale): Messages =>
    MESSAGES[locale] ?? {};
