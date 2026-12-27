import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProjectActor } from "@/lib/project-access";
import { hasSameOrigin, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

const changeRequestSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(3000),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }
  const { id: projectId } = await context.params;
  const actor = await getProjectActor(projectId);
  if (!actor) return NextResponse.json({ message: "Project was not found or access is denied." }, { status: 404 });
  if (actor.memberRole !== "client") {
    return NextResponse.json({ message: "Only the project client can submit a change request." }, { status: 403 });
  }

  const parsed = changeRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ message: "Add a short title and clear description." }, { status: 400 });
  }
  const { error } = await createAdminClient().from("change_requests").insert({
    project_id: projectId,
    requested_by: actor.user.id,
    title: parsed.data.title,
    description: parsed.data.description,
  });
  if (error) {
    console.error("Change request could not be saved", { code: error.code });
    return NextResponse.json({ message: "Change request could not be saved." }, { status: 503 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
