import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProjectActor } from "@/lib/project-access";
import { hasSameOrigin, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";

const createMilestoneSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(2000).optional().default(""),
  dueAt: z.string().date().optional(),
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
  if (actor.memberRole !== "admin" && actor.memberRole !== "team") {
    return NextResponse.json({ message: "Team access is required." }, { status: 403 });
  }
  const parsed = createMilestoneSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ message: "Add a valid milestone title and date." }, { status: 400 });
  }

  const { error } = await createAdminClient().from("milestones").insert({
    project_id: projectId,
    title: parsed.data.title,
    description: parsed.data.description,
    due_at: parsed.data.dueAt ?? null,
  });
  if (error) {
    console.error("Milestone could not be created", { code: error.code });
    return NextResponse.json({ message: "Milestone could not be created." }, { status: 503 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
