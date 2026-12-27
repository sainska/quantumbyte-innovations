"use client";

import { useCallback, useEffect, useState } from "react";

export default function PaystackStatusRefresh({ reference }: { reference: string }) {
  const [message, setMessage] = useState("Checking with Paystack…");
  const [checking, setChecking] = useState(true);

  const performCheck = useCallback(async () => {
    try {
      const response = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reference }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Payment status is unavailable.");
      setMessage(
        result.state === "paid"
          ? "Payment confirmed. Refresh this page to see the updated status."
          : result.state === "pending"
            ? "Paystack has not confirmed the payment yet."
            : "Paystack reports that this transaction did not complete.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Payment status is unavailable.");
    } finally {
      setChecking(false);
    }
  }, [reference]);

  useEffect(() => {
    void performCheck();
  }, [performCheck]);

  function checkAgain() {
    setChecking(true);
    setMessage("");
    void performCheck();
  }

  return (
    <div className="form-actions">
      <button className="button button-secondary" type="button" onClick={checkAgain} disabled={checking}>
        {checking ? "Checking…" : "Check payment status"}
      </button>
      {message && <p className="notice" role="status">{message}</p>}
    </div>
  );
}
