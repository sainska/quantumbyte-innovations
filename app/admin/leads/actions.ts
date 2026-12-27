"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { formatCurrency, fromMinorUnits, toMinorUnits } from "@/lib/currency";
import { leadStatusSchema } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendQuoteApprovalEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/site";

export async function changeLeadStatus(formData: FormData) {
  const { supabase } = await requireStaff();
  const leadId = z.string().uuid().safeParse(formData.get("leadId"));
  const status = leadStatusSchema.safeParse(formData.get("status"));
  if (!leadId.success || !status.success) redirect("/admin/leads?error=invalid");

  const { error } = await supabase
    .from("leads")
    .update({ status: status.data })
    .eq("id", leadId.data);
  if (error) {
    console.error("Lead status could not be updated", { code: error.code });
    redirect("/admin/leads?error=update");
  }
  redirect("/admin/leads?updated=1");
}

export async function updateQuote(formData: FormData) {
  await requireAdmin();
  const quoteId = z.string().uuid().safeParse(formData.get("quoteId"));
  const status = z.enum(["draft", "approved", "declined", "expired"]).safeParse(formData.get("status"));
  const depositValue = z.string().trim().safeParse(formData.get("depositAmount"));
  if (!quoteId.success || !status.success || !depositValue.success) {
    redirect("/admin/leads?error=invalid");
  }

  const admin = createAdminClient();
  const { data: current, error: readError } = await admin
    .from("quotes")
    .select("id, lead_id, public_token, total_amount_minor, currency, status")
    .eq("id", quoteId.data)
    .single();
  if (readError || !current) {
    console.error("Quote could not be loaded for update", { code: readError?.code });
    redirect("/admin/leads?error=quote");
  }

  let depositAmountMinor: number | null = null;
  if (depositValue.data) {
    const parsedAmount = z.coerce.number().int().positive().safeParse(depositValue.data);
    if (!parsedAmount.success) redirect("/admin/leads?error=invalid");
    depositAmountMinor = toMinorUnits(parsedAmount.data, current.currency);
    if (depositAmountMinor >= current.total_amount_minor) {
      redirect("/admin/leads?error=deposit");
    }
  }

  const { error } = await admin
    .from("quotes")
    .update({
      status: status.data,
      deposit_amount_minor: depositAmountMinor,
      approved_at: status.data === "approved" ? new Date().toISOString() : null,
    })
    .eq("id", quoteId.data);
  if (error) {
    console.error("Quote could not be updated", { code: error.code });
    redirect("/admin/leads?error=quote");
  }
  if (status.data === "approved" && current.status !== "approved") {
    const { data: lead, error: leadError } = await admin
      .from("leads")
      .select("name, email")
      .eq("id", current.lead_id)
      .single();
    if (leadError || !lead) redirect("/admin/leads?error=quote");
    let emailStatus: "sent" | "failed" | "not_configured";
    try {
      emailStatus = await sendQuoteApprovalEmail({
        email: lead.email,
        name: lead.name,
        url: new URL(`/quote/${current.public_token}`, getSiteUrl()).toString(),
        amount: formatCurrency(fromMinorUnits(current.total_amount_minor, current.currency), current.currency),
      });
    } catch (emailError) {
      console.error("Approved quote email failed", emailError instanceof Error ? emailError.message : "Unknown error");
      emailStatus = "failed";
    }
    const { error: eventError } = await admin.from("lead_events").insert({
      lead_id: current.lead_id,
      event_type: "quote_approved",
      details: { email_status: emailStatus },
    });
    if (eventError) console.error("Quote approval event could not be recorded", { code: eventError.code });
    if (emailStatus !== "sent") redirect(`/admin/leads?updated=1&email=${emailStatus}`);
  }
  redirect("/admin/leads?updated=1");
}

export async function createProjectFromLead(formData: FormData) {
  await requireAdmin();
  const leadId = z.string().uuid().safeParse(formData.get("leadId"));
  const name = z.string().trim().min(2).max(120).safeParse(formData.get("name"));
  if (!leadId.success || !name.success) redirect("/admin/leads?error=invalid");

  const admin = createAdminClient();
  const { data: lead, error: leadError } = await admin
    .from("leads")
    .select("id, email")
    .eq("id", leadId.data)
    .single();
  if (leadError || !lead) redirect("/admin/leads?error=project");

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", lead.email)
    .maybeSingle();
  if (profileError || !profile) redirect("/admin/leads?error=no-account");

  const { data: existing } = await admin
    .from("projects")
    .select("id")
    .eq("lead_id", lead.id)
    .maybeSingle();
  if (existing) redirect("/admin/leads?error=project-exists");

  const { data: quote } = await admin
    .from("quotes")
    .select("id")
    .eq("lead_id", lead.id)
    .maybeSingle();

  const { data: project, error: projectError } = await admin
    .from("projects")
    .insert({
      lead_id: lead.id,
      quote_id: quote?.id ?? null,
      name: name.data,
      created_by: (await requireAdmin()).user.id,
    })
    .select("id")
    .single();
  if (projectError || !project) {
    console.error("Project could not be created", { code: projectError?.code });
    redirect("/admin/leads?error=project");
  }

  const { error: memberError } = await admin
    .from("project_members")
    .insert({ project_id: project.id, user_id: profile.id, member_role: "client" });
  if (memberError) {
    await admin.from("projects").delete().eq("id", project.id);
    console.error("Project client could not be assigned", { code: memberError.code });
    redirect("/admin/leads?error=project");
  }

  redirect("/admin/leads?project=created");
}
