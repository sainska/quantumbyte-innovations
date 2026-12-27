import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const initializeResponseSchema = z.object({
  status: z.literal(true),
  data: z.object({
    authorization_url: z.string().url(),
    reference: z.string().min(1),
  }),
});

const verifyResponseSchema = z.object({
  status: z.literal(true),
  data: z.object({
    status: z.string(),
    reference: z.string(),
    amount: z.number().int().nonnegative(),
    currency: z.string(),
    id: z.number().int().positive(),
  }),
});

type PaystackVerifyResult = {
  state: "paid" | "pending" | "failed" | "unknown";
};

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("Paystack server credentials are not configured.");
  if (!/^(sk_live_|sk_test_)[A-Za-z0-9]+$/.test(key)) {
    throw new Error("PAYSTACK_SECRET_KEY has an invalid format.");
  }
  if (process.env.NODE_ENV === "production" && key.startsWith("sk_test_")) {
    throw new Error("Production checkout requires a live Paystack secret key.");
  }
  return key;
}

export function newPaymentReference(): string {
  return `qb_${randomUUID().replaceAll("-", "")}`;
}

export async function initializePaystackTransaction(input: {
  email: string;
  amountMinor: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  paymentId: string;
  purpose: string;
}) {
  const key = secretKey();
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountMinor,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: {
        payment_id: input.paymentId,
        purpose: input.purpose,
      },
    }),
  });

  const result = initializeResponseSchema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !result.success || result.data.data.reference !== input.reference) {
    console.error("Paystack transaction initialization failed", { status: response.status });
    throw new Error("Paystack could not start this payment.");
  }
  return result.data.data.authorization_url;
}

export async function verifyAndSettlePaystackPayment(
  reference: string,
  eventName: string,
): Promise<PaystackVerifyResult> {
  const key = secretKey();
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .select("reference, amount_minor, currency, status")
    .eq("reference", reference)
    .maybeSingle();

  if (paymentError) {
    console.error("Payment lookup failed", { code: paymentError.code });
    throw new Error("Payment status is temporarily unavailable.");
  }
  if (!payment) return { state: "unknown" };
  if (payment.status === "paid") return { state: "paid" };

  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    },
  );
  const result = verifyResponseSchema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !result.success) {
    console.error("Paystack verification failed", { status: response.status });
    throw new Error("Paystack could not verify this payment.");
  }

  const transaction = result.data.data;
  if (transaction.reference !== reference) return { state: "unknown" };
  if (transaction.status !== "success") {
    return { state: transaction.status === "failed" ? "failed" : "pending" };
  }
  if (
    transaction.amount !== payment.amount_minor ||
    transaction.currency !== payment.currency
  ) {
    console.error("Paystack transaction did not match the saved payment", { reference });
    return { state: "failed" };
  }

  const { data: settled, error: settleError } = await admin.rpc("settle_paystack_payment", {
    p_reference: reference,
    p_transaction_id: String(transaction.id),
    p_amount_minor: transaction.amount,
    p_currency: transaction.currency,
    p_event_name: eventName,
  });
  if (settleError || settled !== true) {
    console.error("Verified Paystack payment could not be settled", {
      reference,
      code: settleError?.code,
    });
    throw new Error("Verified payment could not be recorded.");
  }
  return { state: "paid" };
}

export function verifyPaystackSignature(rawBody: string, signature: string | null): boolean {
  const key = secretKey();
  if (!signature || !/^[a-f0-9]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", key).update(rawBody).digest();
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
