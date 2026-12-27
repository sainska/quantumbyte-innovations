import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Work",
  description: "A look at the kind of software and automation QuantumByte Innovations builds.",
};

export default function WorkPage() {
  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Work</p>
        <h1>Useful work, measured by what it improves.</h1>
        <p>We are preparing project examples for publication. No client names or results are shown without permission.</p>
      </header>
      <div className="panel empty-state">
        <h2>Project examples are being prepared.</h2>
        <p>Tell us what you are trying to improve and we can discuss a relevant approach.</p>
        <Link className="button" href="/contact">Talk about your project</Link>
      </div>
    </section>
  );
}
