/*
    Purpose: Public-facing Village Promise Community Impact Dashboard (/impact).
    All data is resolved on the server and passed through `gateDashboardPayload`
    (sampleGate.ts) before reaching client components so sample values never
    reach production and privacy suppression rules remain server-only.
    URL state: ?area=...&place=...&year=... (defaults omitted).

    #129: real data. Public baselines come from the checked-in snapshot
    (src/lib/impact/data/public-baselines.json); reach and BHG housing metrics
    from Salesforce-synced housing records and the education tables.
*/

import { bostonToday } from "@/lib/baseline-calculation";
import { getAllData } from "@/lib/getAllData";
import { getEducationData } from "@/lib/getEducationData";
import { PUBLIC_SNAPSHOT } from "@/lib/impact/publicBaselines";
import type { RawImpactSearchParams } from "@/lib/impact/query";
import { getRequestMessages } from "@/lib/impact/i18n/server";
import { buildImpactDashboardPayload } from "@/lib/impact/realData";
import { gateDashboardPayload } from "@/lib/impact/sampleGate";

import ImpactDashboard from "./components/ImpactDashboard";
import { LanguageProvider } from "./components/LanguageProvider";

/** A database outage shows public data with BHG figures marked unavailable. */
async function loadOrNull<T>(
    load: () => Promise<T>,
    what: string
): Promise<T | null> {
    try {
        return await load();
    } catch (err) {
        console.error(`/impact: ${what} unavailable`, err);
        return null;
    }
}

export default async function Impact({
    searchParams,
}: {
    searchParams: Promise<RawImpactSearchParams>;
}) {
    const params = await searchParams;
    const [{ locale, messages }, housing, education] = await Promise.all([
        getRequestMessages(),
        loadOrNull(() => getAllData(), "housing records"),
        loadOrNull(() => getEducationData(), "education tables"),
    ]);

    const rawPayload = buildImpactDashboardPayload(params, {
        housing,
        education: education && {
            students: education.students,
            attendance: education.attendance,
        },
        snapshot: PUBLIC_SNAPSHOT,
        today: bostonToday(),
    });
    const payload = gateDashboardPayload(rawPayload);

    return (
        <main lang={locale} className="min-h-screen bg-bhg-canvas text-bhg-ink">
            <LanguageProvider locale={locale} messages={messages}>
                <ImpactDashboard payload={payload} />
            </LanguageProvider>
        </main>
    );
}
