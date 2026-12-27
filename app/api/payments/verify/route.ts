import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/rate-limit";
import { hasSameOrigin, readJson } from "@/lib/http";
import { verifyAndSettlePaystackPayment } from "@/lib/paystack";

const requestSchema = z.object({ reference: z.string().regex(/^qb_[a-f0-9]{32}$/) });

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }
  const parsed = requestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return NextResponse.json({ message: "Payment reference is invalid." }, { status: 400 });
  }

  try {
    if (!(await enforceRateLimit(request, "payment-verify", 12, 300))) {
      return NextResponse.json({ message: "Try again in a few minutes." }, { status: 429 });
    }
    const result = await verifyAndSettlePaystackPayment(parsed.data.reference, "browser.verify");
    return NextResponse.json(result);
  } catch (error) {
    console.error("Payment status request failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Payment status is temporarily unavailable." }, { status: 503 });
  }
}
