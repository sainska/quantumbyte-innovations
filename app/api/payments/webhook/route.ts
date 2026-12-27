import { NextRequest, NextResponse } from "next/server";
import { verifyAndSettlePaystackPayment, verifyPaystackSignature } from "@/lib/paystack";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  let validSignature = false;
  try {
    validSignature = verifyPaystackSignature(
      rawBody,
      request.headers.get("x-paystack-signature"),
    );
  } catch (error) {
    console.error("Paystack webhook is not configured", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Webhook is not configured." }, { status: 503 });
  }
  if (!validSignature) {
    return NextResponse.json({ message: "Webhook signature is invalid." }, { status: 401 });
  }

  let event: { event?: unknown; data?: { reference?: unknown } };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ message: "Webhook payload is invalid." }, { status: 400 });
  }

  if (event.event !== "charge.success" || typeof event.data?.reference !== "string") {
    return NextResponse.json({ received: true });
  }

  try {
    const result = await verifyAndSettlePaystackPayment(event.data.reference, "charge.success");
    if (result.state === "failed" || result.state === "unknown") {
      return NextResponse.json({ message: "Payment could not be verified." }, { status: 400 });
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Paystack webhook processing failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Webhook processing failed." }, { status: 503 });
  }
}
