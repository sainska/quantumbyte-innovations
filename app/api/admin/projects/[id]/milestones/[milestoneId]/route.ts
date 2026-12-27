import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProjectActor } from "@/lib/project-access";
import { hasSameOrigin, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

const statusSchema = z.object({
  status: z.enum(["upcoming", "in_progress", "ready_for_approval", "complete"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; milestoneId: string }> },
) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }
  const { id: projectId, milestoneId } = await context.params;
  const actor = await getProjectActor(projectId);
  if (!actor) return NextResponse.json({ message: "Project was not found or access is denied." }, { status: 404 });
  if (actor.memberRole !== "admin" && actor.memberRole !== "team") {
    return NextResponse.json({ message: "Team access is required." }, { status: 403 });
  }
  const parsed = statusSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ message: "Select a valid milestone status." }, { status: 400 });
  }

  const { data: updated, error } = await createAdminClient()
    .from("milestones")
    .update({
      status: parsed.data.status,
      ...(parsed.data.status !== "complete" ? { approved_at: null, approved_by: null } : {}),
    })
    .eq("id", milestoneId)
    .eq("project_id", projectId)
    .select("id")
    .maybeSingle();
  if (error || !updated) {
    if (error) console.error("Milestone status could not be updated", { code: error.code });
    return NextResponse.json({ message: "Milestone status could not be updated." }, { status: error ? 503 : 404 });
  }
  return NextResponse.json({ ok: true });
}
