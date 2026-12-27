import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Client portal",
  robots: { index: false, follow: false },
};

export default async function PortalPage() {
  const { supabase, profile } = await requireProfile();
  const { data: projects, error } = await supabase
    .from("projects")
    .select("id, name, summary, status, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Your projects could not be loaded.");

  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Client portal</p>
        <h1>Welcome{profile.display_name ? `, ${profile.display_name}` : ""}.</h1>
        <p>Project status, approvals, files, invoices, and requests in one place.</p>
        {(profile.role === "admin" || profile.role === "team") && (
          <div className="inline-actions">
            <Link className="button button-secondary" href="/admin/leads">Open lead pipeline</Link>
          </div>
        )}
      </header>
      {!projects?.length ? (
        <div className="panel empty-state">
          <h2>No projects assigned yet</h2>
          <p>When a project is assigned to your account, it will appear here.</p>
          <Link className="button button-secondary" href="/contact">Contact the team</Link>
        </div>
      ) : (
        <div className="grid grid-2 section-compact">
          {projects.map((project) => (
            <article className="card" key={project.id}>
              <p className="eyebrow">{project.status.replaceAll("_", " ")}</p>
              <h2>{project.name}</h2>
              <p>{project.summary || "Project workspace"}</p>
              <Link className="text-link" href={`/portal/projects/${project.id}`}>Open project</Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
