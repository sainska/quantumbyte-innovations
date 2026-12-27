import "server-only";
import { Resend } from "resend";

type LeadNotification = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  businessSize: string;
  budget: number;
  currency: string;
  score: number;
  estimateLow: number;
  estimateHigh: number;
  projectName: string;
};

type DeliveryStatus = "sent" | "failed" | "not_configured";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character]!;
  });
}

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return null;
  return { client: new Resend(apiKey), from };
}

async function deliver(to: string, subject: string, html: string): Promise<DeliveryStatus> {
  try {
    const sender = getResend();
    if (!sender) return "not_configured";
    const { error } = await sender.client.emails.send({
      from: sender.from,
      to,
      subject,
      html,
    });
    if (error) {
      console.error("Email delivery failed", { name: error.name, message: error.message });
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error("Email delivery failed", error instanceof Error ? error.message : "Unknown error");
    return "failed";
  }
}

export async function routeLeadEmail(
  lead: LeadNotification,
): Promise<DeliveryStatus> {
  const safeName = escapeHtml(lead.name);
  const estimate = `${escapeHtml(lead.currency)} ${lead.estimateLow.toLocaleString()}–${lead.estimateHigh.toLocaleString()}`;
  if (lead.score >= 70) {
    const founderEmail = process.env.FOUNDER_EMAIL;
    if (!founderEmail) return "not_configured";
    return deliver(
      founderEmail,
      `Qualified project request: ${safeName}`,
      `<p>A new lead scored ${lead.score}/100.</p>
       <p>Name: ${safeName}<br>Email: ${escapeHtml(lead.email)}<br>
       Phone: ${escapeHtml(lead.phone)}<br>Company: ${escapeHtml(lead.company || "Not provided")}<br>
       Business size: ${escapeHtml(lead.businessSize)}<br>Project: ${escapeHtml(lead.projectName)}<br>
       Budget: ${escapeHtml(lead.currency)} ${lead.budget.toLocaleString()}<br>
       Estimate range: ${estimate}</p>
       <p>Lead ID: ${escapeHtml(lead.id)}</p>`,
    );
  }

  const isBookingLead = lead.score >= 40;
  const destination = isBookingLead ? process.env.BOOKING_URL : process.env.GUIDE_URL;
  if (!destination) return "not_configured";
  const safeDestination = escapeHtml(destination);
  const message = isBookingLead
    ? "Choose a time to discuss your project:"
    : "Here is a short guide to help you plan your project:";
  return deliver(
    lead.email,
    isBookingLead ? "Choose a time to discuss your project" : "Your project planning guide",
    `<p>Hello ${safeName},</p><p>${message}</p>
     <p><a href="${safeDestination}">${safeDestination}</a></p>`,
  );
}

export async function sendContactNotification(input: {
  name: string;
  email: string;
  message: string;
}): Promise<DeliveryStatus> {
  const founderEmail = process.env.FOUNDER_EMAIL;
  if (!founderEmail) return "not_configured";
  return deliver(
    founderEmail,
    `Website contact request from ${escapeHtml(input.name)}`,
    `<p>Name: ${escapeHtml(input.name)}<br>Email: ${escapeHtml(input.email)}</p>
     <p>${escapeHtml(input.message).replace(/\n/g, "<br>")}</p>`,
  );
}

export async function sendQuoteApprovalEmail(input: {
  email: string;
  name: string;
  url: string;
  amount: string;
}): Promise<DeliveryStatus> {
  return deliver(
    input.email,
    "Your project quote is ready",
    `<p>Hello ${escapeHtml(input.name)},</p>
     <p>Your approved project quote is ready to review: ${escapeHtml(input.amount)}.</p>
     <p><a href="${escapeHtml(input.url)}">Review your quote</a></p>`,
  );
}

export async function sendInvoiceNotification(input: {
  email: string;
  invoiceNumber: string;
  description: string;
  amount: string;
  url: string;
}): Promise<DeliveryStatus> {
  return deliver(
    input.email,
    `Invoice ${escapeHtml(input.invoiceNumber)} is ready`,
    `<p>Your project invoice is ready.</p>
     <p>${escapeHtml(input.invoiceNumber)} — ${escapeHtml(input.description)}<br>
     Amount: ${escapeHtml(input.amount)}</p>
     <p>Sign in to your project portal to review and pay this invoice:</p>
     <p><a href="${escapeHtml(input.url)}">Open project portal</a></p>`,
  );
}
