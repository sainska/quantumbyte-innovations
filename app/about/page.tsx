import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description: "QuantumByte Innovations builds practical software and automation for small and midsize businesses.",
};

export default function AboutPage() {
  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">About QuantumByte</p>
        <h1>Make good tools do more of the work.</h1>
        <p>
          QuantumByte Innovations builds automation and custom software for small
          and midsize businesses. We focus on clear scopes, secure delivery, and
          software teams can use in their day-to-day work.
        </p>
      </header>
      <div className="grid grid-2 section-compact">
        <article className="card">
          <h2>Start with the process</h2>
          <p>We learn how work moves today, find the avoidable friction, and agree on a useful outcome before building.</p>
        </article>
        <article className="card">
          <h2>Keep delivery understandable</h2>
          <p>Scope, timeline, approvals, and handoff are visible so your team knows what is happening and what comes next.</p>
        </article>
      </div>
      <div className="inline-actions">
        <Link className="button" href="/estimate">Estimate a project</Link>
        <a className="button button-secondary" href="tel:+254759587277">Call +254 759 587 277</a>
      </div>
    </section>
  );
}
