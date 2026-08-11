import { blankProfile, type CompanyProfile, type Lead } from "../../../lib/workspace";
import { createWorkspaceRepository } from "../../../db/workspace-repository";

function message(error: unknown) {
  const value = error instanceof Error ? error.message : "Unexpected workspace error.";
  if (value.includes("no such table")) {
    return "The demo database is not ready yet. Apply the included D1 migration and try again.";
  }
  if (value.includes("UNIQUE constraint failed")) {
    return "That demo ID is already in use. Choose a different ID and try again.";
  }
  return value;
}

export async function GET(request: Request) {
  try {
    const company = new URL(request.url).searchParams.get("company") ?? undefined;
    return Response.json(await createWorkspaceRepository().getSnapshot(company));
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "create" | "save" | "publish" | "duplicate" | "delete" | "reset" | "add-lead";
      key?: string;
      profile?: CompanyProfile;
      lead?: Lead;
    };
    const repository = createWorkspaceRepository();

    switch (body.action) {
      case "create":
        return Response.json(await repository.create(body.profile ?? blankProfile()), { status: 201 });
      case "save":
      case "publish":
        if (!body.key || !body.profile) throw new Error("Company key and profile are required.");
        return Response.json(await repository.save(body.key, body.profile, body.action === "publish"));
      case "duplicate":
        if (!body.key) throw new Error("Company key is required.");
        return Response.json(await repository.duplicate(body.key), { status: 201 });
      case "delete":
        if (!body.key) throw new Error("Company key is required.");
        return Response.json(await repository.delete(body.key));
      case "reset":
        if (!body.key) throw new Error("Company key is required.");
        return Response.json(await repository.reset(body.key));
      case "add-lead":
        if (!body.key || !body.lead) throw new Error("Company key and lead are required.");
        return Response.json(await repository.addLead(body.key, body.lead), { status: 201 });
      default:
        return Response.json({ error: "Unsupported workspace action." }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: message(error) }, { status: 500 });
  }
}
