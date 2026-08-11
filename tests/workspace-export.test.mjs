import assert from "node:assert/strict";
import test from "node:test";

import { companyExportJson, leadsExportCsv } from "../lib/workspace-export.ts";
import { initialLeads, starterProfile } from "../lib/workspace.ts";

test("company export keeps the draft, published snapshot, and leads together", () => {
  const draft = { ...starterProfile, headline: "Unpublished change" };
  const content = companyExportJson(
    draft,
    starterProfile,
    initialLeads,
    new Date("2026-08-11T00:00:00.000Z"),
  );
  const exported = JSON.parse(content);

  assert.equal(exported.exportedAt, "2026-08-11T00:00:00.000Z");
  assert.equal(exported.company.headline, "Unpublished change");
  assert.equal(exported.published.headline, starterProfile.headline);
  assert.deepEqual(exported.leads, initialLeads);
});

test("lead CSV export is valid for empty data and escaped content", () => {
  assert.equal(leadsExportCsv([]).split("\r\n").length, 1);

  const csv = leadsExportCsv([
    { ...initialLeads[0], name: 'Alex "AJ" Morgan', summary: "Leak, kitchen\r\nWater isolated" },
  ]);

  assert.match(csv, /"Alex ""AJ"" Morgan"/);
  assert.match(csv, /"Leak, kitchen\r\nWater isolated"/);
  assert.equal(csv.split("\r\n").length, 3);
});
