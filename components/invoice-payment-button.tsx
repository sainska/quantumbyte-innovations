"use client";

import { useState } from "react";
import PaystackCheckoutButton from "@/components/paystack-checkout-button";

export default function InvoicePaymentButton({ invoiceId }: { invoiceId: string }) {
  const [confirmed, setConfirmed] = useState(false);
  if (confirmed) {
    return <PaystackCheckoutButton purpose="invoice" invoiceId={invoiceId} />;
  }
  return (
    <button className="button button-small" type="button" onClick={() => setConfirmed(true)}>
      Continue to secure checkout
    </button>
  );
}
