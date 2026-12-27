import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function requireProfile(nextPath = "/portal") {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, display_name, role")
    .eq("id", user.id)
    .single();
  if (error || !profile) {
    console.error("Authenticated profile could not be loaded", { code: error?.code });
    throw new Error("Your account profile could not be loaded.");
  }
  return { supabase, user, profile };
}

export async function requireStaff() {
  const context = await requireProfile();
  if (context.profile.role !== "team" && context.profile.role !== "admin") {
    redirect("/portal");
  }
  return context;
}

export async function requireAdmin() {
  const context = await requireProfile();
  if (context.profile.role !== "admin") redirect("/portal");
  return context;
}
