import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);
const previewRoot = new URL("../app/_sites-preview/", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Switchboard workspace", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="en-AU">/i);
  assert.match(
    html,
    /<title>Switchboard \| AI receptionist demos that feel real<\/title>/i,
  );
  assert.match(html, /Make their demo feel real\./);
  assert.match(html, /Harbour &amp; Pine Plumbing/);
  assert.match(html, /Company setup/);
  assert.match(html, /Live demo/);
  assert.match(html, /Lead inbox/);
  assert.match(html, /aria-label="Main navigation"/);
});

test("contains the complete interactive demo surfaces", async () => {
  const [page, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(page, /function AdminView\(/);
  assert.match(page, /function DemoSite\(/);
  assert.match(page, /function ChatPanel\(/);
  assert.match(page, /function VoicePanel\(/);
  assert.match(page, /function LeadInbox\(/);
  assert.match(page, /window\.localStorage\.setItem\("switchboard-published"/);
  assert.match(page, /navigator\.clipboard\.writeText\(link\)/);
  assert.match(css, /@media \(max-width: 1100px\)/);
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /Readability pass/);
  assert.match(css, /\.field-grid input,[\s\S]*?font-size: 14px/);
  assert.match(css, /\.message p \{ font-size: 14px/);
  assert.match(css, /\.public-services p \{ min-height: 66px; font-size: 14px/);
});

test("has product metadata and no disposable starter preview", async () => {
  const [layout, packageJson] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /Switchboard \| AI receptionist demos that feel real/);
  assert.match(layout, /images: \[\{ url: `\$\{baseUrl\}\/og\.png`/);
  assert.doesNotMatch(layout, /codex-preview|_sites-preview|Starter Project/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(
    access(new URL("SkeletonPreview.tsx", previewRoot)),
  );
  await assert.rejects(access(new URL("public/_sites-preview", templateRoot)));
});
