import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatCurrency, fromMinorUnits } from "@/lib/currency";
import PaystackCheckoutButton from "@/components/paystack-checkout-button";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Project quote",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }> };

export default async function PublicQuotePage({ params }: Props) {
  const { token } = await params;
  const admin = createAdminClient();
  const { data: quote, error } = await admin
    .from("quotes")
    .select("id, lead_id, project_type, currency, total_amount_minor, estimate_low_minor, estimate_high_minor, deposit_amount_minor, status, expires_at, quote_addons(label, amount_minor)")
    .eq("public_token", token)
    .maybeSingle();

  if (error || !quote || !["approved", "deposit_paid"].includes(quote.status)) notFound();
  if (quote.expires_at && new Date(quote.expires_at) < new Date()) notFound();

  const { data: lead, error: leadError } = await admin
    .from("leads")
    .select("name")
    .eq("id", quote.lead_id)
    .single();
  if (leadError || !lead) throw new Error("Quote details could not be loaded.");

  return (
    <article className="shell">
      <header className="page-heading">
        <p className="eyebrow">Approved project quote</p>
        <h1>Project scope and estimate.</h1>
        <p>This private link is for the intended recipient. Final delivery follows the agreed project scope.</p>
      </header>
      <section className="panel quote-public section-compact">
        <p>Prepared for <strong>{lead.name}</strong></p>
        <p className="quote-total">
          {formatCurrency(fromMinorUnits(quote.total_amount_minor, quote.currency), quote.currency)}
        </p>
        <p className="helper-text">
          Planning range: {formatCurrency(fromMinorUnits(quote.estimate_low_minor, quote.currency), quote.currency)}
          {" – "}
          {formatCurrency(fromMinorUnits(quote.estimate_high_minor, quote.currency), quote.currency)}
        </p>
        {quote.quote_addons.length > 0 && (
          <div>
            <h2>Included add-ons</h2>
            <ul className="list-checks">
              {quote.quote_addons.map((addon) => (
                <li key={addon.label}>
                  {addon.label}: {formatCurrency(fromMinorUnits(addon.amount_minor, quote.currency), quote.currency)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {quote.expires_at && <p className="helper-text">Quote expires {new Date(quote.expires_at).toLocaleDateString()}.</p>}
        <div className="inline-actions">
          {quote.status === "approved" && quote.deposit_amount_minor && (
            <PaystackCheckoutButton purpose="deposit" quoteToken={token} />
          )}
          {quote.status === "approved" && (
            <PaystackCheckoutButton purpose="quote" quoteToken={token} />
          )}
          {quote.status === "deposit_paid" && (
            <p className="notice notice-success">Deposit received. The project team will issue the remaining invoice through the client portal.</p>
          )}
        </div>
        <p className="helper-text">Secure checkout is hosted by Paystack. Available payment methods depend on the merchant account and currency.</p>
      </section>
    </article>
  );
}
