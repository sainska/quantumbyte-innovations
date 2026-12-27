import { NextRequest, NextResponse } from "next/server";
import { getProjectActor } from "@/lib/project-access";
import { hasSameOrigin } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string; milestoneId: string }> },
) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }
  const { id: projectId, milestoneId } = await context.params;
  const actor = await getProjectActor(projectId);
  if (!actor) return NextResponse.json({ message: "Project was not found or access is denied." }, { status: 404 });
  if (actor.memberRole !== "client") {
    return NextResponse.json({ message: "Only the project client can approve a milestone." }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data: milestone, error: readError } = await admin
    .from("milestones")
    .select("id, status")
    .eq("id", milestoneId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (readError || !milestone) {
    return NextResponse.json({ message: "Milestone was not found." }, { status: 404 });
  }
  if (milestone.status !== "ready_for_approval") {
    return NextResponse.json({ message: "This milestone is not waiting for approval." }, { status: 409 });
  }

  const { error } = await admin
    .from("milestones")
    .update({
      status: "approved",
      approved_by: actor.user.id,
      approved_at: new Date().toISOString(),
    })
    .eq("id", milestoneId)
    .eq("project_id", projectId)
    .eq("status", "ready_for_approval");
  if (error) {
    console.error("Milestone approval failed", { code: error.code });
    return NextResponse.json({ message: "Milestone approval could not be saved." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
