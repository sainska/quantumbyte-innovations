import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How QuantumByte Innovations handles information submitted through this website.",
};

export default function PrivacyPage() {
  return (
    <article className="shell legal-copy">
      <header className="page-heading">
        <p className="eyebrow">Privacy</p>
        <h1>Your information and this website.</h1>
        <p>This draft explains the data flows implemented on this site and must be reviewed by the business owner before launch.</p>
      </header>
      <section>
        <h2>Information you submit</h2>
        <p>Contact and estimate forms collect the details you enter so the team can respond, assess a request, and prepare a project estimate.</p>
      </section>
      <section>
        <h2>Payments</h2>
        <p>Checkout is handled by Paystack. This site does not collect or store card numbers, PINs, or mobile money authorization codes.</p>
      </section>
      <section>
        <h2>Service providers</h2>
        <p>Supabase provides database and authentication services. Resend sends requested business emails. Each provider processes data under its own terms.</p>
      </section>
      <section>
        <h2>Requests about your data</h2>
        <p>Use the contact details on the contact page to request access, correction, or deletion of information you submitted.</p>
      </section>
      <p className="notice">Owner review required: add the applicable business identity, jurisdiction, retention periods, and contact email before production launch.</p>
    </article>
  );
}
