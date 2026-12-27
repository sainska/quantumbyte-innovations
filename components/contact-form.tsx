"use client";

import { FormEvent, useState } from "react";

type FormState =
  | { kind: "idle" | "sending" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

export default function ContactForm() {
  const [state, setState] = useState<FormState>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ kind: "sending" });
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          message: formData.get("message"),
          consent: formData.get("consent") === "on",
          website: formData.get("website"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "We could not submit your message.");
      form.reset();
      setState({
        kind: "success",
        message: result.message,
      });
    } catch (error) {
      setState({
        kind: "error",
        message: error instanceof Error ? error.message : "We could not submit your message.",
      });
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="contact-name">Name</label>
          <input id="contact-name" name="name" autoComplete="name" required maxLength={100} />
        </div>
        <div className="field">
          <label htmlFor="contact-email">Email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="contact-message">How can we help?</label>
        <textarea id="contact-message" name="message" required minLength={10} maxLength={5000} />
      </div>
      <label className="choice">
        <input type="checkbox" name="consent" required />
        <span>I agree to the handling of this message as described in the privacy notice.</span>
      </label>
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.kind === "error" && <p className="notice notice-error" role="alert">{state.message}</p>}
      {state.kind === "success" && <p className="notice notice-success" role="status">{state.message}</p>}
      <button className="button" type="submit" disabled={state.kind === "sending"}>
        {state.kind === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
