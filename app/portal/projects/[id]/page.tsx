import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { fromMinorUnits, formatCurrency } from "@/lib/currency";
import {
  ChangeRequestForm,
  ChangeRequestStatusControl,
  MilestoneApproval,
  MilestoneStatusControl,
  ProjectFileUpload,
} from "@/components/portal-actions";
import InvoicePaymentButton from "@/components/invoice-payment-button";
import CreateInvoiceForm from "@/components/create-invoice-form";
import MilestoneManager from "@/components/milestone-manager";
import { signOut } from "@/app/login/actions";

export const metadata: Metadata = {
  title: "Project workspace",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile(`/portal/projects/${id}`);
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, name, summary, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (projectError || !project) notFound();

  const [milestonesResult, filesResult, invoicesResult, changesResult] = await Promise.all([
    supabase.from("milestones").select("id, title, description, due_at, status").eq("project_id", id).order("due_at"),
    supabase.from("project_files").select("id, file_name, content_type, size_bytes, created_at").eq("project_id", id).order("created_at", { ascending: false }),
    supabase.from("invoices").select("id, invoice_number, description, currency, amount_minor, due_at, status").eq("project_id", id).order("created_at", { ascending: false }),
    supabase.from("change_requests").select("id, title, description, status, created_at").eq("project_id", id).order("created_at", { ascending: false }),
  ]);
  if (milestonesResult.error || filesResult.error || invoicesResult.error || changesResult.error) {
    throw new Error("Project details could not be loaded.");
  }

  const { data: membership } = await supabase
    .from("project_members")
    .select("member_role")
    .eq("project_id", id)
    .eq("user_id", profile.id)
    .maybeSingle();
  const isClient = membership?.member_role === "client";
  const canManageProject = profile.role === "admin" || membership?.member_role === "team";
  const currencies = [...new Set((invoicesResult.data ?? []).map((invoice) => invoice.currency))];
  const defaultCurrency = process.env.PAYSTACK_DEFAULT_CURRENCY ?? "KES";

  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Project · {project.status.replaceAll("_", " ")}</p>
        <h1>{project.name}</h1>
        <p>{project.summary || "Project workspace and delivery updates."}</p>
        <Link className="text-link" href="/portal">Back to portal</Link>
      </header>

      <div className="portal-sections section-compact">
        <section className="card">
          <h2>Milestones and approvals</h2>
          {!milestonesResult.data?.length ? (
            <p className="helper-text">Milestones will appear here when the delivery plan is set.</p>
          ) : (
            <div className="portal-list">
              {milestonesResult.data.map((milestone) => (
                <article className="portal-row" key={milestone.id}>
                  <div>
                    <h3>{milestone.title}</h3>
                    <p>{milestone.description}</p>
                    <span className="status-label">{milestone.status.replaceAll("_", " ")}</span>
                    {milestone.due_at && <span className="helper-text"> · Due {milestone.due_at}</span>}
                  </div>
                  {isClient && milestone.status === "ready_for_approval" && (
                    <MilestoneApproval projectId={id} milestoneId={milestone.id} />
                  )}
                  {canManageProject && (
                    <MilestoneStatusControl projectId={id} milestoneId={milestone.id} status={milestone.status} />
                  )}
                </article>
              ))}
            </div>
          )}
          {canManageProject && <MilestoneManager projectId={id} />}
        </section>

        <section className="card">
          <h2>Project files</h2>
          {!filesResult.data?.length ? (
            <p className="helper-text">No files have been shared yet.</p>
          ) : (
            <ul className="portal-list">
              {filesResult.data.map((file) => (
                <li className="portal-row" key={file.id}>
                  <span>{file.file_name}</span>
                  <a className="text-link" href={`/api/portal/files/${file.id}`}>Download securely</a>
                </li>
              ))}
            </ul>
          )}
          {isClient || profile.role === "team" || profile.role === "admin" ? (
            <ProjectFileUpload projectId={id} />
          ) : null}
        </section>

        <section className="card">
          <h2>Invoices</h2>
          {!invoicesResult.data?.length ? (
            <p className="helper-text">No invoices have been issued.</p>
          ) : (
            <div className="portal-list">
              {invoicesResult.data.map((invoice) => (
                <article className="portal-row" key={invoice.id}>
                  <div>
                    <h3>{invoice.invoice_number}</h3>
                    <p>{invoice.description}</p>
                    <p className="helper-text">
                      {formatCurrency(fromMinorUnits(invoice.amount_minor, invoice.currency), invoice.currency)}
                      {" · "}{invoice.status}
                      {invoice.due_at && ` · Due ${invoice.due_at}`}
                    </p>
                  </div>
                  {isClient && invoice.status === "sent" && <InvoicePaymentButton invoiceId={invoice.id} />}
                </article>
              ))}
            </div>
          )}
          {profile.role === "admin" && (
            <div className="invoice-create">
              <h3>Issue an invoice</h3>
              <CreateInvoiceForm projectId={id} currency={currencies[0] ?? defaultCurrency} />
            </div>
          )}
        </section>

        <section className="card">
          <h2>Change requests</h2>
          {!changesResult.data?.length ? (
            <p className="helper-text">No change requests have been submitted.</p>
          ) : (
            <div className="portal-list">
              {changesResult.data.map((change) => (
                <article className="portal-row" key={change.id}>
                  <div>
                    <h3>{change.title}</h3>
                    <p>{change.description}</p>
                    <span className="status-label">{change.status}</span>
                  </div>
                  {canManageProject && (
                    <ChangeRequestStatusControl projectId={id} requestId={change.id} status={change.status} />
                  )}
                </article>
              ))}
            </div>
          )}
          {isClient && <ChangeRequestForm projectId={id} />}
        </section>
      </div>
      <form action={signOut} className="portal-signout">
        <button type="submit" className="button button-secondary button-small">Sign out</button>
      </form>
    </section>
  );
}
