"use client";

import { FormEvent, useState } from "react";

function ActionMessage({ message, error }: { message: string; error: boolean }) {
  if (!message) return null;
  return <p className={error ? "notice notice-error" : "notice notice-success"} role={error ? "alert" : "status"}>{message}</p>;
}

export function MilestoneApproval({ projectId, milestoneId }: { projectId: string; milestoneId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function approve() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/portal/projects/${projectId}/milestones/${milestoneId}/approve`, {
        method: "POST",
        headers: { "content-type": "application/json" },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Approval could not be saved.");
      setMessage("Milestone approved.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Approval could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="portal-action">
      <button className="button button-small" type="button" onClick={approve} disabled={busy}>
        {busy ? "Saving…" : "Approve milestone"}
      </button>
      <ActionMessage message={message} error={Boolean(message && message !== "Milestone approved.")} />
    </div>
  );
}

export function MilestoneStatusControl({
  projectId,
  milestoneId,
  status,
}: {
  projectId: string;
  milestoneId: string;
  status: string;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/milestones/${milestoneId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: new FormData(form).get("status") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Milestone status could not be updated.");
      setMessage("Milestone status updated.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Milestone status could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="inline-form" onSubmit={update}>
      <label className="sr-only" htmlFor={`milestone-status-${milestoneId}`}>Milestone status</label>
      <select id={`milestone-status-${milestoneId}`} name="status" defaultValue={status === "approved" ? "complete" : status}>
        {["upcoming", "in_progress", "ready_for_approval", "complete"].map((value) => (
          <option value={value} key={value}>{value.replaceAll("_", " ")}</option>
        ))}
      </select>
      <button className="button button-secondary button-small" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Update"}
      </button>
      {message && <ActionMessage message={message} error={!message.startsWith("Milestone status updated")} />}
    </form>
  );
}

export function ChangeRequestStatusControl({
  projectId,
  requestId,
  status,
}: {
  projectId: string;
  requestId: string;
  status: string;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    try {
      const response = await fetch(`/api/admin/projects/${projectId}/change-requests/${requestId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: new FormData(form).get("status") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Request status could not be updated.");
      setMessage("Request status updated.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request status could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="inline-form" onSubmit={update}>
      <label className="sr-only" htmlFor={`change-status-${requestId}`}>Change request status</label>
      <select id={`change-status-${requestId}`} name="status" defaultValue={status}>
        {["submitted", "reviewing", "approved", "declined", "complete"].map((value) => (
          <option value={value} key={value}>{value}</option>
        ))}
      </select>
      <button className="button button-secondary button-small" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Update"}
      </button>
      {message && <ActionMessage message={message} error={!message.startsWith("Request status updated")} />}
    </form>
  );
}

export function ProjectFileUpload({ projectId }: { projectId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    try {
      const response = await fetch(`/api/portal/projects/${projectId}/files`, {
        method: "POST",
        body: new FormData(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "File could not be uploaded.");
      setMessage("File uploaded.");
      form.reset();
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "File could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={upload}>
      <div className="field">
        <label htmlFor={`upload-${projectId}`}>Upload a project file</label>
        <input id={`upload-${projectId}`} type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt" required />
        <small>Maximum 4 MB. PDF, JPEG, PNG, WebP, or plain text.</small>
      </div>
      <button className="button button-secondary button-small" type="submit" disabled={busy}>
        {busy ? "Uploading…" : "Upload file"}
      </button>
      <ActionMessage message={message} error={Boolean(message && message !== "File uploaded.")} />
    </form>
  );
}

export function ChangeRequestForm({ projectId }: { projectId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    try {
      const response = await fetch(`/api/portal/projects/${projectId}/change-requests`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Request could not be submitted.");
      setMessage("Change request submitted.");
      form.reset();
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`change-title-${projectId}`}>What would you like changed?</label>
        <input id={`change-title-${projectId}`} name="title" required minLength={3} maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor={`change-description-${projectId}`}>Details</label>
        <textarea id={`change-description-${projectId}`} name="description" required minLength={10} maxLength={3000} />
      </div>
      <button className="button button-secondary button-small" type="submit" disabled={busy}>
        {busy ? "Submitting…" : "Submit change request"}
      </button>
      <ActionMessage message={message} error={Boolean(message && message !== "Change request submitted.")} />
    </form>
  );
}
