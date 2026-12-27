"use client";

import { FormEvent, useState } from "react";

export default function MilestoneManager({ projectId }: { projectId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function createMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: values.get("title"),
          description: values.get("description"),
          dueAt: values.get("dueAt") || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Milestone could not be created.");
      setMessage("Milestone added.");
      form.reset();
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Milestone could not be created.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={createMilestone}>
      <div className="field">
        <label htmlFor={`milestone-title-${projectId}`}>Milestone title</label>
        <input id={`milestone-title-${projectId}`} name="title" required minLength={3} maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor={`milestone-description-${projectId}`}>Description</label>
        <textarea id={`milestone-description-${projectId}`} name="description" maxLength={2000} />
      </div>
      <div className="field">
        <label htmlFor={`milestone-due-${projectId}`}>Due date</label>
        <input id={`milestone-due-${projectId}`} type="date" name="dueAt" />
      </div>
      <button className="button button-secondary button-small" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Add milestone"}
      </button>
      {message && <p className="notice" role="status">{message}</p>}
    </form>
  );
}
