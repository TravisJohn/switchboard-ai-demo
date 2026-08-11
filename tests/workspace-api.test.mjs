import assert from "node:assert/strict";
import test from "node:test";

import {
  handleWorkspaceGet,
  handleWorkspacePost,
  WorkspaceRequestError,
} from "../lib/workspace-api.ts";
import { blankProfile, initialLeads, starterProfile } from "../lib/workspace.ts";

const company = {
  key: "company-test",
  profile: starterProfile,
  published: starterProfile,
  isLive: true,
  leadCount: initialLeads.length,
  updatedAt: "2026-08-11T00:00:00.000Z",
  publishedAt: "2026-08-11T00:00:00.000Z",
};

const snapshot = { companies: [company], company, leads: initialLeads };

function repository(overrides = {}) {
  return {
    getSnapshot: async () => snapshot,
    create: async () => snapshot,
    save: async () => snapshot,
    duplicate: async () => snapshot,
    delete: async () => snapshot,
    reset: async () => snapshot,
    addLead: async () => snapshot,
    ...overrides,
  };
}

function post(body, repo = repository()) {
  return handleWorkspacePost(
    new Request("http://localhost/api/workspace", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    repo,
    blankProfile,
  );
}

test("workspace API routes every supported storage action", async () => {
  const calls = [];
  const repo = repository({
    getSnapshot: async (selected) => { calls.push(["get", selected]); return snapshot; },
    create: async (profile) => { calls.push(["create", profile.id]); return snapshot; },
    save: async (key, profile, publish) => { calls.push(["save", key, profile.id, publish]); return snapshot; },
    duplicate: async (key) => { calls.push(["duplicate", key]); return snapshot; },
    delete: async (key) => { calls.push(["delete", key]); return snapshot; },
    reset: async (key) => { calls.push(["reset", key]); return snapshot; },
    addLead: async (key, lead) => { calls.push(["add-lead", key, lead.id]); return snapshot; },
  });

  const getResponse = await handleWorkspaceGet(
    new Request("http://localhost/api/workspace?company=company-test"),
    repo,
  );
  assert.equal(getResponse.status, 200);

  const responses = await Promise.all([
    post({ action: "create", profile: starterProfile }, repo),
    post({ action: "save", key: company.key, profile: starterProfile }, repo),
    post({ action: "publish", key: company.key, profile: starterProfile }, repo),
    post({ action: "duplicate", key: company.key }, repo),
    post({ action: "delete", key: company.key }, repo),
    post({ action: "reset", key: company.key }, repo),
    post({ action: "add-lead", key: company.key, lead: initialLeads[0] }, repo),
  ]);

  assert.deepEqual(responses.map((response) => response.status), [201, 200, 200, 201, 200, 200, 201]);
  assert.deepEqual(calls, [
    ["get", "company-test"],
    ["create", starterProfile.id],
    ["save", company.key, starterProfile.id, false],
    ["save", company.key, starterProfile.id, true],
    ["duplicate", company.key],
    ["delete", company.key],
    ["reset", company.key],
    ["add-lead", company.key, initialLeads[0].id],
  ]);
});

test("workspace API rejects malformed and incomplete requests", async () => {
  const cases = [
    ["{", 400, /valid JSON/i],
    [null, 400, /JSON object/i],
    [{ action: "unknown" }, 400, /Unsupported/i],
    [{ action: "save", profile: starterProfile }, 400, /Company key/i],
    [{ action: "save", key: company.key }, 400, /company profile/i],
    [{ action: "create", profile: { ...starterProfile, services: [] } }, 400, /services/i],
    [{ action: "create", profile: { ...starterProfile, primaryColor: "red" } }, 400, /hex colour/i],
    [{ action: "create", profile: { ...starterProfile, sourceUrl: "javascript:alert(1)" } }, 400, /HTTP or HTTPS/i],
    [{ action: "add-lead", key: company.key, lead: { ...initialLeads[0], score: 101 } }, 400, /score/i],
    [{ action: "add-lead", key: company.key, lead: { ...initialLeads[0], channel: "email" } }, 400, /channel/i],
  ];

  for (const [body, status, message] of cases) {
    const response = await post(body);
    assert.equal(response.status, status);
    assert.match((await response.json()).error, message);
  }
});

test("workspace API returns useful storage errors without leaking unexpected failures", async () => {
  const notFound = await post(
    { action: "delete", key: "missing" },
    repository({ delete: async () => { throw new WorkspaceRequestError(404, "Company profile not found."); } }),
  );
  assert.equal(notFound.status, 404);
  assert.deepEqual(await notFound.json(), { error: "Company profile not found." });

  const conflict = await post(
    { action: "delete", key: company.key },
    repository({ delete: async () => { throw new WorkspaceRequestError(409, "Keep at least one company profile in the workspace."); } }),
  );
  assert.equal(conflict.status, 409);

  const unavailable = await handleWorkspaceGet(
    new Request("http://localhost/api/workspace"),
    repository({ getSnapshot: async () => { throw new Error("Cloudflare D1 binding `DB` is unavailable."); } }),
  );
  assert.equal(unavailable.status, 503);

  const unexpected = await handleWorkspaceGet(
    new Request("http://localhost/api/workspace"),
    repository({ getSnapshot: async () => { throw new Error("secret internal detail"); } }),
  );
  assert.equal(unexpected.status, 500);
  assert.deepEqual(await unexpected.json(), { error: "Unexpected workspace error." });
});
