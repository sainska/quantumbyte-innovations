import Link from "next/link";
import PaystackStatusRefresh from "@/components/paystack-status-refresh";

export default async function PaymentCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const query = await searchParams;
  const reference = query.reference ?? query.trxref;

  return (
    <section className="shell page-heading">
      <p className="eyebrow">Payment status</p>
      <h1>Payment status</h1>
      {reference ? (
        <>
          <p className="helper-text">Reference: <code>{reference}</code></p>
          <PaystackStatusRefresh reference={reference} />
        </>
      ) : (
        <p className="lede">No payment reference was provided. Check your invoice or contact the project team.</p>
      )}
      <div className="inline-actions">
        <Link className="button" href="/portal">Go to client portal</Link>
        <Link className="button button-secondary" href="/contact">Contact us</Link>
      </div>
    </section>
  );
}
