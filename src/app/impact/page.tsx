/*
    Purpose: Public-facing Village Promise Community Impact Dashboard (/impact).
    All data is resolved on the server and passed through `gateDashboardPayload`
    (sampleGate.ts) before reaching client components so sample values never
    reach production and privacy suppression rules remain server-only.
    URL state: ?area=...&place=...&year=... (defaults omitted).
*/

import {
    AVAILABLE_YEARS,
    DEFAULT_YEAR,
    parseImpactQuery,
    type RawImpactSearchParams,
} from "@/lib/impact/query";
import { buildSampleDashboardPayload } from "@/lib/impact/sampleData";
import { gateDashboardPayload } from "@/lib/impact/sampleGate";

import ImpactDashboard from "./components/ImpactDashboard";

export default async function Impact({
    searchParams,
}: {
    searchParams: Promise<RawImpactSearchParams>;
}) {
    const params = await searchParams;
    const query = parseImpactQuery(params, {
        availableYears: AVAILABLE_YEARS,
        defaultYear: DEFAULT_YEAR,
    });

    const rawPayload = buildSampleDashboardPayload(query);
    const payload = gateDashboardPayload(rawPayload);

    return (
        <main className="min-h-screen bg-bhg-canvas text-bhg-ink">
            <ImpactDashboard payload={payload} />
        </main>
    );
}
