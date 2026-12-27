import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { changeLeadStatus, createProjectFromLead, updateQuote } from "@/app/admin/leads/actions";
import { formatCurrency, fromMinorUnits } from "@/lib/currency";

export const metadata: Metadata = {
  title: "Lead pipeline",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ error?: string; updated?: string; project?: string; email?: string }>;
};

function errorText(code?: string) {
  const errors: Record<string, string> = {
    invalid: "Check the submitted values and try again.",
    update: "The lead status could not be updated.",
    quote: "The quote could not be updated.",
    deposit: "Deposit must be lower than the full quote amount.",
    project: "Project creation failed. Check project and member records.",
    "no-account": "The lead needs a client account before a portal project can be assigned.",
    "project-exists": "A project has already been created for this lead.",
  };
  return code ? errors[code] ?? "The request could not be completed." : undefined;
}

export default async function AdminLeadsPage({ searchParams }: Props) {
  const { supabase, profile } = await requireStaff();
  const query = await searchParams;
  const { data: leads, error } = await supabase
    .from("leads")
    .select("id, name, email, phone, company, budget, currency, score, status, created_at, quotes(id, status, public_token, total_amount_minor, estimate_low_minor, estimate_high_minor, currency, deposit_amount_minor)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Lead pipeline could not be loaded.");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:8080";

  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Admin</p>
        <h1>Lead pipeline</h1>
        <p>Review saved requests, update the pipeline, and approve a quote before sharing its private link.</p>
      </header>
      {query.updated && <p className="notice notice-success" role="status">Changes saved.</p>}
      {query.email && <p className="notice" role="status">Quote saved, but quote email delivery is {query.email}. Share the private link below manually.</p>}
      {query.project && <p className="notice notice-success" role="status">Project created and assigned to the client account.</p>}
      {query.error && <p className="notice notice-error" role="alert">{errorText(query.error)}</p>}
      {!leads?.length ? (
        <div className="panel empty-state">
          <h2>No requests yet</h2>
          <p>New estimate requests will appear here after the database is configured.</p>
        </div>
      ) : (
        <div className="lead-list section-compact">
          {leads.map((lead) => (
            <article className="card lead-card" key={lead.id}>
              <div className="lead-summary">
                <div>
                  <p className="eyebrow">Score {lead.score}/100</p>
                  <h2>{lead.name}</h2>
                  <p>{lead.email} · {lead.phone}</p>
                  <p className="helper-text">
                    {lead.company || "Business name not provided"} · Budget {formatCurrency(Number(lead.budget), lead.currency)} · {new Date(lead.created_at).toLocaleDateString()}
                  </p>
                </div>
                <form action={changeLeadStatus} className="inline-form">
                  <input type="hidden" name="leadId" value={lead.id} />
                  <label className="sr-only" htmlFor={`status-${lead.id}`}>Lead status</label>
                  <select id={`status-${lead.id}`} name="status" defaultValue={lead.status}>
                    {["new", "contacted", "qualified", "won", "lost"].map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                  <button className="button button-small" type="submit">Update</button>
                </form>
              </div>
              {lead.quotes.map((quote) => (
                <div className="quote-admin" key={quote.id}>
                  <div>
                    <strong>Estimate range:</strong>{" "}
                    {formatCurrency(fromMinorUnits(quote.estimate_low_minor, quote.currency), quote.currency)} – {formatCurrency(fromMinorUnits(quote.estimate_high_minor, quote.currency), quote.currency)}
                    <p className="helper-text">Current quote: {quote.status}</p>
                    {quote.status === "approved" && (
                      <a className="text-link" href={`${siteUrl}/quote/${quote.public_token}`} target="_blank" rel="noreferrer">
                        Open private quote link
                      </a>
                    )}
                  </div>
                  {profile.role === "admin" && quote.status !== "paid" && quote.status !== "deposit_paid" && (
                    <form action={updateQuote} className="inline-form quote-form">
                      <input type="hidden" name="quoteId" value={quote.id} />
                      <label>
                        Status
                        <select name="status" defaultValue={quote.status}>
                          {["draft", "approved", "declined", "expired"].map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Deposit ({quote.currency}, optional)
                        <input type="number" name="depositAmount" min="0" step="1" defaultValue={quote.deposit_amount_minor ? fromMinorUnits(quote.deposit_amount_minor, quote.currency) : ""} />
                      </label>
                      <button className="button button-small" type="submit">Save quote</button>
                    </form>
                  )}
                  {profile.role === "admin" && (
                    <form action={createProjectFromLead} className="inline-form">
                      <input type="hidden" name="leadId" value={lead.id} />
                      <label>
                        Portal project name
                        <input name="name" required minLength={2} maxLength={120} defaultValue={lead.company || `${lead.name}'s project`} />
                      </label>
                      <button className="button button-secondary button-small" type="submit">Create client project</button>
                    </form>
                  )}
                </div>
              ))}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
