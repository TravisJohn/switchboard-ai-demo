import { and, count, desc, eq } from "drizzle-orm";
import { getDb } from ".";
import { companies, leads } from "./schema";
import {
  initialLeads,
  starterProfile,
  type CompanyProfile,
  type CompanyRecord,
  type Lead,
  type WorkspaceSnapshot,
} from "../lib/workspace";

export interface WorkspaceRepository {
  getSnapshot(company?: string): Promise<WorkspaceSnapshot>;
  create(profile: CompanyProfile): Promise<WorkspaceSnapshot>;
  save(key: string, profile: CompanyProfile, publish: boolean): Promise<WorkspaceSnapshot>;
  duplicate(key: string): Promise<WorkspaceSnapshot>;
  delete(key: string): Promise<WorkspaceSnapshot>;
  reset(key: string): Promise<WorkspaceSnapshot>;
  addLead(key: string, lead: Lead): Promise<WorkspaceSnapshot>;
}

type CompanyRow = typeof companies.$inferSelect;

function profileFromRow(row: CompanyRow): CompanyProfile {
  return {
    id: row.slug,
    sourceUrl: row.sourceUrl,
    name: row.name,
    shortName: row.shortName,
    headline: row.headline,
    subheading: row.subheading,
    phone: row.phone,
    email: row.email,
    primaryColor: row.primaryColor,
    serviceArea: row.serviceArea,
    hours: row.hours,
    services: row.services,
    greeting: row.greeting,
  };
}

function profileValues(profile: CompanyProfile) {
  return {
    slug: profile.id,
    sourceUrl: profile.sourceUrl,
    name: profile.name,
    shortName: profile.shortName,
    headline: profile.headline,
    subheading: profile.subheading,
    phone: profile.phone,
    email: profile.email,
    primaryColor: profile.primaryColor,
    serviceArea: profile.serviceArea,
    hours: profile.hours,
    services: profile.services,
    greeting: profile.greeting,
  };
}

function leadValues(companyKey: string, lead: Lead) {
  return {
    key: `${companyKey}:${lead.id}`,
    companyKey,
    displayId: lead.id,
    name: lead.name,
    initials: lead.initials,
    request: lead.request,
    suburb: lead.suburb,
    fit: lead.fit,
    score: lead.score,
    channel: lead.channel,
    time: lead.time,
    booking: lead.booking,
    summary: lead.summary,
  };
}

function leadFromRow(row: typeof leads.$inferSelect): Lead {
  return {
    id: row.displayId,
    name: row.name,
    initials: row.initials,
    request: row.request,
    suburb: row.suburb,
    fit: row.fit,
    score: row.score,
    channel: row.channel,
    time: row.time,
    booking: row.booking,
    summary: row.summary,
  };
}

async function availableSlug(requested: string, excludeKey?: string) {
  const db = await getDb();
  const base = requested.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || "company-demo";
  for (let suffix = 0; suffix < 100; suffix += 1) {
    const candidate = suffix === 0 ? base : `${base}-${suffix + 1}`;
    const [existing] = await db.select({ key: companies.key }).from(companies).where(eq(companies.slug, candidate)).limit(1);
    if (!existing || existing.key === excludeKey) return candidate;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

async function seedLeads(companyKey: string, sampleLeads: Lead[] = initialLeads) {
  const db = await getDb();
  if (sampleLeads.length) {
    await db.insert(leads).values(sampleLeads.map((lead) => leadValues(companyKey, lead)));
  }
}

async function ensureSeeded() {
  const db = await getDb();
  const [{ value }] = await db.select({ value: count() }).from(companies);
  if (value > 0) return;

  const key = "company-harbour-pine";
  await db.insert(companies).values({
    key,
    ...profileValues(starterProfile),
    publishedProfile: starterProfile,
    baselineProfile: starterProfile,
    isLive: true,
    publishedAt: new Date().toISOString(),
  });
  await seedLeads(key);
}

async function companyRecords(): Promise<CompanyRecord[]> {
  const db = await getDb();
  const rows = await db
    .select({ company: companies, leadCount: count(leads.key) })
    .from(companies)
    .leftJoin(leads, eq(leads.companyKey, companies.key))
    .groupBy(companies.key)
    .orderBy(desc(companies.updatedAt), companies.name);
  return rows.map(({ company, leadCount }) => ({
    key: company.key,
    profile: profileFromRow(company),
    published: company.publishedProfile,
    isLive: company.isLive,
    leadCount,
    updatedAt: company.updatedAt,
    publishedAt: company.publishedAt,
  }));
}

async function snapshot(company?: string): Promise<WorkspaceSnapshot> {
  await ensureSeeded();
  const db = await getDb();
  const records = await companyRecords();
  const selected = records.find((item) => item.key === company || item.profile.id === company) ?? records[0];
  if (!selected) throw new Error("No company profiles are available.");
  const leadRows = await db.select().from(leads).where(eq(leads.companyKey, selected.key)).orderBy(desc(leads.createdAt), desc(leads.displayId));
  return { companies: records, company: selected, leads: leadRows.map(leadFromRow) };
}

export function createWorkspaceRepository(): WorkspaceRepository {
  return {
    getSnapshot: snapshot,

    async create(profile) {
      await ensureSeeded();
      const db = await getDb();
      const key = `company-${crypto.randomUUID()}`;
      const created = { ...profile, id: await availableSlug(profile.id) };
      await db.insert(companies).values({
        key,
        ...profileValues(created),
        publishedProfile: created,
        baselineProfile: created,
        isLive: false,
      });
      await seedLeads(key);
      return snapshot(key);
    },

    async save(key, profile, publish) {
      await ensureSeeded();
      const db = await getDb();
      const [current] = await db.select().from(companies).where(eq(companies.key, key)).limit(1);
      if (!current) throw new Error("Company profile not found.");
      const saved = { ...profile, id: await availableSlug(profile.id, key) };
      const now = new Date().toISOString();
      await db.update(companies).set({
        ...profileValues(saved),
        updatedAt: now,
        ...(publish ? { publishedProfile: saved, publishedAt: now, isLive: true } : {}),
      }).where(eq(companies.key, key));
      return snapshot(key);
    },

    async duplicate(key) {
      await ensureSeeded();
      const db = await getDb();
      const [source] = await db.select().from(companies).where(eq(companies.key, key)).limit(1);
      if (!source) throw new Error("Company profile not found.");
      const duplicateKey = `company-${crypto.randomUUID()}`;
      const profile = profileFromRow(source);
      const duplicate = {
        ...profile,
        id: await availableSlug(`${profile.id}-copy`),
        name: `${profile.name} copy`,
        services: [...profile.services],
      };
      await db.insert(companies).values({
        key: duplicateKey,
        ...profileValues(duplicate),
        publishedProfile: duplicate,
        baselineProfile: duplicate,
        isLive: false,
      });
      const sourceLeads = await db.select().from(leads).where(eq(leads.companyKey, key));
      await seedLeads(duplicateKey, sourceLeads.map(leadFromRow));
      return snapshot(duplicateKey);
    },

    async delete(key) {
      await ensureSeeded();
      const db = await getDb();
      const [{ value }] = await db.select({ value: count() }).from(companies);
      if (value <= 1) throw new Error("Keep at least one company profile in the workspace.");
      await db.delete(companies).where(eq(companies.key, key));
      return snapshot();
    },

    async reset(key) {
      await ensureSeeded();
      const db = await getDb();
      const [company] = await db.select().from(companies).where(eq(companies.key, key)).limit(1);
      if (!company) throw new Error("Company profile not found.");
      const baseline = company.baselineProfile;
      const now = new Date().toISOString();
      await db.delete(leads).where(eq(leads.companyKey, key));
      await db.update(companies).set({
        ...profileValues(baseline),
        publishedProfile: baseline,
        isLive: true,
        updatedAt: now,
        publishedAt: now,
      }).where(eq(companies.key, key));
      await seedLeads(key);
      return snapshot(key);
    },

    async addLead(key, lead) {
      await ensureSeeded();
      const db = await getDb();
      await db.delete(leads).where(and(eq(leads.companyKey, key), eq(leads.displayId, lead.id)));
      await db.insert(leads).values(leadValues(key, lead));
      return snapshot(key);
    },
  };
}
