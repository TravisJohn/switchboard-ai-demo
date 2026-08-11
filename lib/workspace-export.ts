import type { CompanyProfile, Lead } from "./workspace";

export function companyExportJson(
  company: CompanyProfile,
  published: CompanyProfile,
  leads: Lead[],
  exportedAt = new Date(),
) {
  return JSON.stringify(
    { exportedAt: exportedAt.toISOString(), company, published, leads },
    null,
    2,
  );
}

export function leadsExportCsv(leads: Lead[]) {
  const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const rows = [
    ["Lead ID", "Name", "Request", "Suburb", "Fit", "Score", "Channel", "Booking", "Summary"],
    ...leads.map((lead) => [
      lead.id,
      lead.name,
      lead.request,
      lead.suburb,
      lead.fit,
      lead.score,
      lead.channel,
      lead.booking,
      lead.summary,
    ]),
  ];
  return rows.map((row) => row.map(quote).join(",")).join("\r\n");
}
