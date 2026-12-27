import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isSupportedCurrency } from "@/lib/currency";
import { enforceRateLimit } from "@/lib/rate-limit";
import { hasSameOrigin, readJson } from "@/lib/http";
import { initializePaystackTransaction, newPaymentReference } from "@/lib/paystack";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const paymentRequestSchema = z.discriminatedUnion("purpose", [
  z.object({
    purpose: z.literal("quote"),
    quoteToken: z.string().uuid(),
  }),
  z.object({
    purpose: z.literal("deposit"),
    quoteToken: z.string().uuid(),
  }),
  z.object({
    purpose: z.literal("invoice"),
    invoiceId: z.string().uuid(),
  }),
]);

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }

  try {
    if (!(await enforceRateLimit(request, "payment-init", 10, 300))) {
      return NextResponse.json({ message: "Too many payment attempts. Try again in a few minutes." }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ message: "Payment protection is temporarily unavailable." }, { status: 503 });
  }

  const parsed = paymentRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ message: "A valid approved quote or invoice is required." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    let amountMinor: number;
    let currency: string;
    let email: string;
    let quoteId: string | null = null;
    let invoiceId: string | null = null;
    const purpose = parsed.data.purpose;

    if (purpose === "invoice") {
      const supabase = await createServerSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        return NextResponse.json({ message: "Sign in before paying this invoice." }, { status: 401 });
      }

      const { data: invoice, error } = await supabase
        .from("invoices")
        .select("id, project_id, amount_minor, currency, status")
        .eq("id", parsed.data.invoiceId)
        .eq("status", "sent")
        .maybeSingle();
      if (error || !invoice) {
        return NextResponse.json({ message: "This invoice is unavailable for payment." }, { status: 404 });
      }

      const { data: membership } = await supabase
        .from("project_members")
        .select("member_role")
        .eq("project_id", invoice.project_id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (membership?.member_role !== "client") {
        return NextResponse.json({ message: "Only the project client can pay this invoice." }, { status: 403 });
      }

      amountMinor = invoice.amount_minor;
      currency = invoice.currency;
      email = user.email;
      invoiceId = invoice.id;
    } else {
      const { data: quote, error } = await admin
        .from("quotes")
        .select("id, lead_id, currency, total_amount_minor, deposit_amount_minor, status, expires_at")
        .eq("public_token", parsed.data.quoteToken)
        .maybeSingle();
      if (error || !quote || !["approved", "deposit_paid"].includes(quote.status)) {
        return NextResponse.json({ message: "This quote is unavailable for payment." }, { status: 404 });
      }
      if (quote.expires_at && new Date(quote.expires_at) < new Date()) {
        return NextResponse.json({ message: "This quote has expired. Contact us for an updated quote." }, { status: 410 });
      }
      if (purpose === "deposit" && quote.status !== "approved") {
        return NextResponse.json({ message: "The deposit for this quote has already been paid." }, { status: 409 });
      }
      if (purpose === "deposit" && !quote.deposit_amount_minor) {
        return NextResponse.json({ message: "A deposit has not been configured for this quote." }, { status: 409 });
      }
      if (purpose === "quote" && quote.status !== "approved") {
        return NextResponse.json({ message: "This quote is not available for full payment." }, { status: 409 });
      }

      const { data: lead, error: leadError } = await admin
        .from("leads")
        .select("email")
        .eq("id", quote.lead_id)
        .single();
      if (leadError || !lead) {
        console.error("Quote lead could not be loaded", { code: leadError?.code });
        return NextResponse.json({ message: "This quote is temporarily unavailable." }, { status: 503 });
      }

      amountMinor =
        purpose === "deposit" ? quote.deposit_amount_minor! : quote.total_amount_minor;
      currency = quote.currency;
      email = lead.email;
      quoteId = quote.id;
    }

    if (!isSupportedCurrency(currency)) {
      return NextResponse.json({ message: "This payment currency is not enabled for this account." }, { status: 409 });
    }

    const reference = newPaymentReference();
    const { data: payment, error: insertError } = await admin
      .from("payments")
      .insert({
        quote_id: quoteId,
        invoice_id: invoiceId,
        purpose,
        amount_minor: amountMinor,
        currency,
        reference,
        customer_email: email,
      })
      .select("id")
      .single();
    if (insertError || !payment) {
      console.error("Payment record could not be created", { code: insertError?.code });
      return NextResponse.json({ message: "Payment could not be started. Please try again." }, { status: 503 });
    }

    const origin = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
    try {
      const checkoutUrl = await initializePaystackTransaction({
        email,
        amountMinor,
        currency,
        reference,
        callbackUrl: new URL("/payment/callback", origin).toString(),
        paymentId: payment.id,
        purpose,
      });
      const { error: updateError } = await admin
        .from("payments")
        .update({ checkout_url: checkoutUrl, status: "pending" })
        .eq("id", payment.id);
      if (updateError) {
        console.error("Paystack checkout URL could not be saved", { code: updateError.code });
        return NextResponse.json({ message: "Checkout could not be prepared. Contact the project team." }, { status: 503 });
      }
      return NextResponse.json({ checkoutUrl }, { status: 201 });
    } catch (error) {
      await admin.from("payments").update({ status: "failed" }).eq("id", payment.id);
      throw error;
    }
  } catch (error) {
    console.error("Payment initialization failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { message: "Payment is temporarily unavailable. Please try again or contact the project team." },
      { status: 503 },
    );
  }
}
