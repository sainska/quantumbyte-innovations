import type { Metadata } from "next";
import ContactForm from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Tell us what your business needs to automate or build.",
};

export default function ContactPage() {
  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Contact</p>
        <h1>Tell us what is slowing your team down.</h1>
        <p>Share a little context. We will follow up using the contact details you provide.</p>
      </header>
      <div className="grid grid-2 section-compact contact-layout">
        <div className="card">
          <h2>Send a message</h2>
          <p>We use your details only to respond to this request and assess the project.</p>
          <ContactForm />
        </div>
        <aside className="card contact-aside">
          <h2>Prefer a call?</h2>
          <p>Call the project team directly.</p>
          <a className="button" href="tel:+254759587277">Call +254 759 587 277</a>
          <p className="helper-text">
            You can also visit the <a href="https://github.com/sainska/quantumbyte-innovations" target="_blank" rel="noreferrer">GitHub project page</a>.
          </p>
        </aside>
      </div>
    </section>
  );
}
