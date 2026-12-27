import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function enforceRateLimit(
  request: NextRequest,
  route: string,
  limit = 5,
  windowSeconds = 3600,
): Promise<boolean> {
  const address =
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const bucketKey = createHash("sha256").update(`${route}:${address}`).digest("hex");
  const { data, error } = await createAdminClient().rpc("consume_api_rate_limit", {
    p_bucket_key: bucketKey,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    console.error("Rate limit check failed", { route, code: error.code });
    throw new Error("Request protection is temporarily unavailable.");
  }
  return data === true;
}
