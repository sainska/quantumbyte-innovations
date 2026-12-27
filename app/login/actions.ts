"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().email().max(254);

export async function requestMagicLink(formData: FormData) {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) redirect("/login?error=invalid");
  const requestedNext = formData.get("next");
  const nextPath =
    typeof requestedNext === "string" &&
    requestedNext.startsWith("/") &&
    !requestedNext.startsWith("//") &&
    !requestedNext.includes("\\")
      ? requestedNext
      : "/portal";

  try {
    const supabase = await createServerSupabaseClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:8080";
    const callbackUrl = new URL("/auth/callback", siteUrl);
    callbackUrl.searchParams.set("next", nextPath);
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data.toLowerCase(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: callbackUrl.toString(),
      },
    });
    if (error) {
      console.error("Magic link request failed", { message: error.message });
      redirect("/login?error=send");
    }
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("Magic link service failed", error instanceof Error ? error.message : "Unknown error");
    redirect("/login?error=send");
  }

  redirect(`/login?sent=1&next=${encodeURIComponent(nextPath)}`);
}

export async function signOut() {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error("Sign out failed", { message: error.message });
    throw new Error("Could not sign out. Please try again.");
  }
  redirect("/");
}
