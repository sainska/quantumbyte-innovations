"use client";

import { useState } from "react";

type Props =
  | { purpose: "quote" | "deposit"; quoteToken: string; invoiceId?: never }
  | { purpose: "invoice"; invoiceId: string; quoteToken?: never };

export default function PaystackCheckoutButton(props: Props) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function startCheckout() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(props),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Checkout could not be started.");
      if (typeof result.checkoutUrl !== "string" || !result.checkoutUrl.startsWith("https://checkout.paystack.com/")) {
        throw new Error("Paystack returned an invalid checkout destination.");
      }
      window.location.assign(result.checkoutUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Checkout could not be started.");
      setLoading(false);
    }
  }

  return (
    <div className="checkout-action">
      <button className="button" type="button" onClick={startCheckout} disabled={loading}>
        {loading ? "Opening secure checkout…" : props.purpose === "deposit" ? "Pay deposit" : "Pay securely"}
      </button>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
    </div>
  );
}
