"use client";

import { FormEvent, useMemo, useState } from "react";
import { calculateEstimate } from "@/lib/estimate";
import { addons, offers, type AddonCode, type ProjectType } from "@/lib/offers";

type Props = {
  currency: string;
  locale: string;
  priceRate: number;
  fractionDigits: number;
  initialProject?: string;
};

type LeadFields = {
  name: string;
  email: string;
  phone: string;
  company: string;
  budget: string;
  startsWithin30Days: boolean;
  decisionMaker: boolean;
  businessSize: "micro" | "small" | "midsize" | "enterprise";
};

type SubmissionState =
  | { kind: "idle" | "sending" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

function money(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

export default function EstimatorForm({ currency, locale, priceRate, fractionDigits, initialProject }: Props) {
  const defaultProject = offers.find((offer) => offer.slug === initialProject)?.slug ?? "website";
  const [step, setStep] = useState(1);
  const [projectType, setProjectType] = useState<ProjectType>(defaultProject);
  const [addonCodes, setAddonCodes] = useState<AddonCode[]>([]);
  const [rush, setRush] = useState(false);
  const [consent, setConsent] = useState(false);
  const [fields, setFields] = useState<LeadFields>({
    name: "",
    email: "",
    phone: "",
    company: "",
    budget: "",
    startsWithin30Days: false,
    decisionMaker: false,
    businessSize: "small",
  });
  const [submission, setSubmission] = useState<SubmissionState>({ kind: "idle" });
  const estimate = useMemo(
    () => calculateEstimate({ projectType, addonCodes, rush }, priceRate, fractionDigits),
    [projectType, addonCodes, rush, priceRate, fractionDigits],
  );
  const project = offers.find((offer) => offer.slug === projectType)!;

  function updateField<K extends keyof LeadFields>(key: K, value: LeadFields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function toggleAddon(code: AddonCode) {
    setAddonCodes((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmission({ kind: "sending" });
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...fields,
          budget: Number(fields.budget),
          projectType,
          addonCodes,
          rush,
          currency,
          consent,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "We could not save your request.");
      setSubmission({ kind: "success", message: result.message });
    } catch (error) {
      setSubmission({
        kind: "error",
        message: error instanceof Error ? error.message : "We could not save your request.",
      });
    }
  }

  if (submission.kind === "success") {
    return (
      <section className="panel" aria-live="polite">
        <p className="eyebrow">Request received</p>
        <h2>Thanks, {fields.name}.</h2>
        <p>{submission.message}</p>
        <p className="helper-text">
          This estimate is a planning range, not a binding offer. Final scope and price are confirmed before work begins.
        </p>
      </section>
    );
  }

  return (
    <form className="form panel estimator" onSubmit={submit}>
      <div className="step-heading">
        <p className="eyebrow">Step {step} of 4</p>
        <div className="step-track" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step}>
          <span style={{ width: `${step * 25}%` }} />
        </div>
      </div>

      {step === 1 && (
        <fieldset className="choice-list">
          <legend className="section-title">What would you like to build?</legend>
          {offers.map((offer) => (
            <label className="choice" key={offer.slug}>
              <input
                type="radio"
                name="projectType"
                value={offer.slug}
                checked={projectType === offer.slug}
                onChange={() => setProjectType(offer.slug)}
              />
              <span>
                <strong>{offer.name}</strong>
                <span className="choice-detail">
                  {offer.description} Starting at {money(offer.price * priceRate, currency, locale)}.
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="choice-list">
          <legend className="section-title">Choose any add-ons</legend>
          {addons.map((addon) => (
            <label className="choice" key={addon.code}>
              <input
                type="checkbox"
                checked={addonCodes.includes(addon.code)}
                onChange={() => toggleAddon(addon.code)}
              />
              <span>{addon.name} <strong>+{money(addon.price * priceRate, currency, locale)}</strong></span>
            </label>
          ))}
          <label className="choice">
            <input type="checkbox" checked={rush} onChange={(event) => setRush(event.target.checked)} />
            <span>Rush delivery <strong>× 1.25</strong><span className="choice-detail">Subject to availability.</span></span>
          </label>
        </fieldset>
      )}

      {step === 3 && (
        <div className="form">
          <h2 className="section-title">A little about your project</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="lead-name">Name</label>
              <input id="lead-name" value={fields.name} onChange={(event) => updateField("name", event.target.value)} required minLength={2} maxLength={100} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="lead-email">Email</label>
              <input id="lead-email" type="email" value={fields.email} onChange={(event) => updateField("email", event.target.value)} required maxLength={254} autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="lead-phone">Phone</label>
              <input id="lead-phone" type="tel" value={fields.phone} onChange={(event) => updateField("phone", event.target.value)} required minLength={7} maxLength={24} autoComplete="tel" />
            </div>
            <div className="field">
              <label htmlFor="lead-company">Business name <span className="helper-text">(optional)</span></label>
              <input id="lead-company" value={fields.company} onChange={(event) => updateField("company", event.target.value)} maxLength={120} autoComplete="organization" />
            </div>
            <div className="field">
              <label htmlFor="lead-budget">Project budget ({currency})</label>
              <input id="lead-budget" type="number" min="0" max="100000000" step="1" value={fields.budget} onChange={(event) => updateField("budget", event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="lead-size">Business size</label>
              <select id="lead-size" value={fields.businessSize} onChange={(event) => updateField("businessSize", event.target.value as LeadFields["businessSize"])}>
                <option value="micro">Micro business</option>
                <option value="small">Small business</option>
                <option value="midsize">Midsize business</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="lead-timing">Would you like to start within 30 days?</label>
              <select id="lead-timing" value={String(fields.startsWithin30Days)} onChange={(event) => updateField("startsWithin30Days", event.target.value === "true")}>
                <option value="false">Not within 30 days</option>
                <option value="true">Yes, within 30 days</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="lead-decision-maker">Are you a project decision-maker?</label>
              <select id="lead-decision-maker" value={String(fields.decisionMaker)} onChange={(event) => updateField("decisionMaker", event.target.value === "true")}>
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </div>
          </div>
          <label className="choice">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />
            <span>I agree to be contacted about this request and have read the <a href="/privacy">privacy notice</a>.</span>
          </label>
        </div>
      )}

      {step === 4 && (
        <section aria-labelledby="estimate-result-title">
          <p className="eyebrow">Planning range</p>
          <h2 id="estimate-result-title">{project.name}</h2>
          <p className="estimate-range">
            {money(estimate.low, currency, locale)} – {money(estimate.high, currency, locale)}
          </p>
          <p className="helper-text">This is 90%–130% of the current estimate and is not a binding quote.</p>
          <dl className="estimate-breakdown">
            <div><dt>Starting price</dt><dd>{money(estimate.baseAmount, currency, locale)}</dd></div>
            <div><dt>Add-ons</dt><dd>{money(estimate.addonsAmount, currency, locale)}</dd></div>
            {rush && <div><dt>Rush adjustment</dt><dd>× 1.25</dd></div>}
            <div><dt>Estimate total</dt><dd>{money(estimate.total, currency, locale)}</dd></div>
          </dl>
          <p className="helper-text">We will review your project details before confirming scope, timing, and price.</p>
        </section>
      )}

      {submission.kind === "error" && <p className="notice notice-error" role="alert">{submission.message}</p>}

      <div className="form-actions">
        {step > 1 && (
          <button type="button" className="button button-secondary" onClick={() => setStep((current) => current - 1)}>
            Back
          </button>
        )}
        {step < 4 ? (
          <button type="button" className="button" onClick={() => setStep((current) => current + 1)}>
            Continue
          </button>
        ) : (
          <button type="submit" className="button" disabled={submission.kind === "sending" || !consent}>
            {submission.kind === "sending" ? "Saving request…" : "Send my estimate request"}
          </button>
        )}
      </div>
    </form>
  );
}
