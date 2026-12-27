import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function getProjectActor(projectId: string) {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, role")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) return null;

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .maybeSingle();
  if (projectError || !project) return null;

  if (profile.role === "admin") {
    return { supabase, user, profile, memberRole: "admin" as const };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("project_members")
    .select("member_role")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (membershipError || !membership) return null;
  return { supabase, user, profile, memberRole: membership.member_role as "client" | "team" };
}
