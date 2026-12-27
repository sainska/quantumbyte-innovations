import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { formatCurrency, isSupportedCurrency, toMinorUnits } from "@/lib/currency";
import { sendInvoiceNotification } from "@/lib/email";
import { getSiteUrl } from "@/lib/site";
import { hasSameOrigin, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const invoiceSchema = z.object({
  projectId: z.string().uuid(),
  description: z.string().trim().min(3).max(500),
  amount: z.number().positive().max(100_000_000),
  currency: z.string().regex(/^[A-Z]{3}$/),
  dueAt: z.string().date().optional(),
});

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }
  const parsed = invoiceSchema.safeParse(await readJson(request));
  if (!parsed.success || !isSupportedCurrency(parsed.data?.currency ?? "")) {
    return NextResponse.json({ message: "Check the invoice details and enabled currency." }, { status: 400 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ message: "Sign in is required." }, { status: 401 });
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role !== "admin") {
      return NextResponse.json({ message: "Administrator access is required." }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: project, error: projectError } = await admin
      .from("projects")
      .select("id")
      .eq("id", parsed.data.projectId)
      .single();
    if (projectError || !project) {
      return NextResponse.json({ message: "Project was not found." }, { status: 404 });
    }
    const invoiceNumber = `QB-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const { data: invoice, error } = await admin
      .from("invoices")
      .insert({
        project_id: project.id,
        invoice_number: invoiceNumber,
        description: parsed.data.description,
        currency: parsed.data.currency,
        amount_minor: toMinorUnits(parsed.data.amount, parsed.data.currency),
        due_at: parsed.data.dueAt || null,
        status: "sent",
      })
      .select("id, invoice_number")
      .single();
    if (error || !invoice) {
      console.error("Invoice could not be created", { code: error?.code });
      return NextResponse.json({ message: "Invoice could not be created." }, { status: 503 });
    }
    const { data: clientMembership, error: membershipError } = await admin
      .from("project_members")
      .select("user_id")
      .eq("project_id", project.id)
      .eq("member_role", "client")
      .maybeSingle();
    let notificationStatus: "sent" | "failed" | "not_configured" = "not_configured";
    if (membershipError) {
      console.error("Invoice recipient could not be loaded", { code: membershipError.code });
    } else if (clientMembership) {
      const { data: clientProfile, error: profileError } = await admin
        .from("profiles")
        .select("email")
        .eq("id", clientMembership.user_id)
        .single();
      if (profileError || !clientProfile) {
        console.error("Invoice recipient profile could not be loaded", { code: profileError?.code });
      } else {
        try {
          notificationStatus = await sendInvoiceNotification({
            email: clientProfile.email,
            invoiceNumber: invoice.invoice_number,
            description: parsed.data.description,
            amount: formatCurrency(parsed.data.amount, parsed.data.currency),
            url: new URL(`/portal/projects/${project.id}`, getSiteUrl()).toString(),
          });
        } catch (notificationError) {
          console.error("Invoice email could not be sent", notificationError instanceof Error ? notificationError.message : "Unknown error");
          notificationStatus = "failed";
        }
      }
    }
    return NextResponse.json({ ok: true, invoice, notificationStatus }, { status: 201 });
  } catch (error) {
    console.error("Invoice creation failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Invoice service is temporarily unavailable." }, { status: 503 });
  }
}
