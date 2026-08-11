import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { CompanyProfile } from "../lib/workspace";

export const companies = sqliteTable(
  "companies",
  {
    key: text("key").primaryKey(),
    slug: text("slug").notNull(),
    sourceUrl: text("source_url").notNull(),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    headline: text("headline").notNull(),
    subheading: text("subheading").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    primaryColor: text("primary_color").notNull(),
    serviceArea: text("service_area").notNull(),
    hours: text("hours").notNull(),
    services: text("services", { mode: "json" }).$type<string[]>().notNull(),
    greeting: text("greeting").notNull(),
    publishedProfile: text("published_profile", { mode: "json" }).$type<CompanyProfile>().notNull(),
    baselineProfile: text("baseline_profile", { mode: "json" }).$type<CompanyProfile>().notNull(),
    isLive: integer("is_live", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    publishedAt: text("published_at"),
  },
  (table) => [uniqueIndex("companies_slug_unique").on(table.slug)],
);

export const leads = sqliteTable(
  "leads",
  {
    key: text("key").primaryKey(),
    companyKey: text("company_key")
      .notNull()
      .references(() => companies.key, { onDelete: "cascade" }),
    displayId: text("display_id").notNull(),
    name: text("name").notNull(),
    initials: text("initials").notNull(),
    request: text("request").notNull(),
    suburb: text("suburb").notNull(),
    fit: text("fit", { enum: ["Strong fit", "Possible fit"] }).notNull(),
    score: integer("score").notNull(),
    channel: text("channel", { enum: ["AI chat", "AI phone"] }).notNull(),
    time: text("time").notNull(),
    booking: text("booking").notNull(),
    summary: text("summary").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("leads_company_display_unique").on(table.companyKey, table.displayId),
    index("leads_company_idx").on(table.companyKey),
  ],
);
