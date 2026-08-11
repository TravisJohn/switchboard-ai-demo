import type { CompanyProfile, Lead, WorkspaceSnapshot } from "./workspace";

export type WorkspaceAction =
  | "create"
  | "save"
  | "publish"
  | "duplicate"
  | "delete"
  | "reset"
  | "add-lead";

export interface WorkspaceApiRepository {
  getSnapshot(company?: string): Promise<WorkspaceSnapshot>;
  create(profile: CompanyProfile): Promise<WorkspaceSnapshot>;
  save(key: string, profile: CompanyProfile, publish: boolean): Promise<WorkspaceSnapshot>;
  duplicate(key: string): Promise<WorkspaceSnapshot>;
  delete(key: string): Promise<WorkspaceSnapshot>;
  reset(key: string): Promise<WorkspaceSnapshot>;
  addLead(key: string, lead: Lead): Promise<WorkspaceSnapshot>;
}

export class WorkspaceRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "WorkspaceRequestError";
    this.status = status;
  }
}

type JsonObject = Record<string, unknown>;

const profileFields: Array<keyof Omit<CompanyProfile, "services">> = [
  "id",
  "sourceUrl",
  "name",
  "shortName",
  "headline",
  "subheading",
  "phone",
  "email",
  "primaryColor",
  "serviceArea",
  "hours",
  "greeting",
];

const leadFields: Array<keyof Omit<Lead, "score">> = [
  "id",
  "name",
  "initials",
  "request",
  "suburb",
  "fit",
  "channel",
  "time",
  "booking",
  "summary",
];

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireText(value: unknown, label: string, maximum = 2000) {
  if (typeof value !== "string" || !value.trim()) {
    throw new WorkspaceRequestError(400, `${label} is required.`);
  }
  if (value.length > maximum) {
    throw new WorkspaceRequestError(400, `${label} is too long.`);
  }
}

function validateProfile(value: unknown): asserts value is CompanyProfile {
  if (!isObject(value)) throw new WorkspaceRequestError(400, "A valid company profile is required.");

  for (const field of profileFields) {
    requireText(value[field], `Company ${field}`, field === "greeting" || field === "subheading" ? 4000 : 500);
  }

  if (!Array.isArray(value.services) || value.services.length < 1 || value.services.length > 10) {
    throw new WorkspaceRequestError(400, "Company services must contain between 1 and 10 items.");
  }
  value.services.forEach((service, index) => requireText(service, `Company service ${index + 1}`, 300));

  if (!/^#[0-9a-f]{6}$/i.test(String(value.primaryColor))) {
    throw new WorkspaceRequestError(400, "Company primaryColor must be a six-digit hex colour.");
  }

  try {
    const url = new URL(String(value.sourceUrl));
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Unsupported protocol");
  } catch {
    throw new WorkspaceRequestError(400, "Company sourceUrl must be a valid HTTP or HTTPS URL.");
  }
}

function validateLead(value: unknown): asserts value is Lead {
  if (!isObject(value)) throw new WorkspaceRequestError(400, "A valid lead is required.");
  for (const field of leadFields) requireText(value[field], `Lead ${field}`, field === "summary" ? 4000 : 500);

  if (value.fit !== "Strong fit" && value.fit !== "Possible fit") {
    throw new WorkspaceRequestError(400, "Lead fit must be Strong fit or Possible fit.");
  }
  if (value.channel !== "AI chat" && value.channel !== "AI phone") {
    throw new WorkspaceRequestError(400, "Lead channel must be AI chat or AI phone.");
  }
  if (!Number.isInteger(value.score) || Number(value.score) < 0 || Number(value.score) > 100) {
    throw new WorkspaceRequestError(400, "Lead score must be an integer between 0 and 100.");
  }
}

function requiredKey(value: unknown) {
  requireText(value, "Company key", 200);
  return value as string;
}

async function requestBody(request: Request): Promise<JsonObject> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    throw new WorkspaceRequestError(400, "The request body must be valid JSON.");
  }
  if (!isObject(value)) throw new WorkspaceRequestError(400, "The request body must be a JSON object.");
  return value;
}

function errorResponse(error: unknown) {
  if (error instanceof WorkspaceRequestError) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  const value = error instanceof Error ? error.message : "Unexpected workspace error.";
  if (value.includes("no such table")) {
    return Response.json(
      { error: "The demo database is not ready yet. Apply the included D1 migration and try again." },
      { status: 503 },
    );
  }
  if (value.includes("D1 binding") && value.includes("unavailable")) {
    return Response.json({ error: "The demo database is temporarily unavailable." }, { status: 503 });
  }
  if (value.includes("UNIQUE constraint failed")) {
    return Response.json({ error: "That demo ID is already in use. Choose a different ID and try again." }, { status: 409 });
  }
  if (value.includes("FOREIGN KEY constraint failed")) {
    return Response.json({ error: "Company profile not found." }, { status: 404 });
  }
  return Response.json({ error: "Unexpected workspace error." }, { status: 500 });
}

export async function handleWorkspaceGet(request: Request, repository: WorkspaceApiRepository) {
  try {
    const company = new URL(request.url).searchParams.get("company") ?? undefined;
    return Response.json(await repository.getSnapshot(company));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function handleWorkspacePost(
  request: Request,
  repository: WorkspaceApiRepository,
  defaultProfile: () => CompanyProfile,
) {
  try {
    const body = await requestBody(request);

    switch (body.action) {
      case "create": {
        const profile = body.profile ?? defaultProfile();
        validateProfile(profile);
        return Response.json(await repository.create(profile), { status: 201 });
      }
      case "save":
      case "publish": {
        const key = requiredKey(body.key);
        validateProfile(body.profile);
        return Response.json(await repository.save(key, body.profile, body.action === "publish"));
      }
      case "duplicate":
        return Response.json(await repository.duplicate(requiredKey(body.key)), { status: 201 });
      case "delete":
        return Response.json(await repository.delete(requiredKey(body.key)));
      case "reset":
        return Response.json(await repository.reset(requiredKey(body.key)));
      case "add-lead": {
        const key = requiredKey(body.key);
        validateLead(body.lead);
        return Response.json(await repository.addLead(key, body.lead), { status: 201 });
      }
      default:
        throw new WorkspaceRequestError(400, "Unsupported workspace action.");
    }
  } catch (error) {
    return errorResponse(error);
  }
}
