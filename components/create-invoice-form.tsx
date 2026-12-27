"use client";

import { FormEvent, useState } from "react";

export default function CreateInvoiceForm({
  projectId,
  currency,
}: {
  projectId: string;
  currency: string;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          projectId,
          description: values.get("description"),
          amount: Number(values.get("amount")),
          currency,
          dueAt: values.get("dueAt") || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Invoice could not be created.");
      setMessage(
        result.notificationStatus === "sent"
          ? `Invoice ${result.invoice.invoice_number} created and emailed to the client.`
          : `Invoice ${result.invoice.invoice_number} created, but the client notification was ${result.notificationStatus}.`,
      );
      form.reset();
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Invoice could not be created.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`invoice-description-${projectId}`}>Invoice description</label>
        <input id={`invoice-description-${projectId}`} name="description" required minLength={3} maxLength={500} />
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor={`invoice-amount-${projectId}`}>Amount ({currency})</label>
          <input id={`invoice-amount-${projectId}`} type="number" name="amount" min="1" step="1" required />
        </div>
        <div className="field">
          <label htmlFor={`invoice-due-${projectId}`}>Due date</label>
          <input id={`invoice-due-${projectId}`} type="date" name="dueAt" />
        </div>
      </div>
      <button className="button button-small" type="submit" disabled={busy}>
        {busy ? "Creating…" : "Create invoice"}
      </button>
      {message && <p className="notice" role="status">{message}</p>}
    </form>
  );
}
