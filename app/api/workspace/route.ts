import { blankProfile } from "../../../lib/workspace";
import { createWorkspaceRepository } from "../../../db/workspace-repository";
import { handleWorkspaceGet, handleWorkspacePost } from "../../../lib/workspace-api";

export async function GET(request: Request) {
  return handleWorkspaceGet(request, createWorkspaceRepository());
}

export async function POST(request: Request) {
  return handleWorkspacePost(request, createWorkspaceRepository(), blankProfile);
}
