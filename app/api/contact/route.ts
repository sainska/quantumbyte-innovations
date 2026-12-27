import { NextRequest, NextResponse } from "next/server";
import { sendContactNotification } from "@/lib/email";
import { hasSameOrigin, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { contactInputSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }

  try {
    if (!(await enforceRateLimit(request, "contact"))) {
      return NextResponse.json(
        { message: "Too many messages were submitted. Please try again later." },
        { status: 429 },
      );
    }

    const body = await readJson(request);
    if (typeof body === "object" && body !== null && "website" in body && body.website) {
      return NextResponse.json({ message: "Submission could not be accepted." }, { status: 400 });
    }

    const parsed = contactInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Check your name, email, message, and consent, then try again." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: saved, error: saveError } = await admin
      .from("contact_messages")
      .insert({
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        message: parsed.data.message,
      })
      .select("id")
      .single();

    if (saveError) {
      console.error("Contact message could not be saved", { code: saveError.code });
      return NextResponse.json(
        { message: "We could not save your message. Please call +254 759 587 277." },
        { status: 503 },
      );
    }

    const notificationStatus = await sendContactNotification(parsed.data);
    const { error: statusError } = await admin
      .from("contact_messages")
      .update({ notification_status: notificationStatus })
      .eq("id", saved.id);
    if (statusError) {
      console.error("Contact notification status could not be recorded", {
        messageId: saved.id,
        code: statusError.code,
      });
    }

    const message =
      notificationStatus === "sent"
        ? "Your message has been received. We will follow up using the email you provided."
        : "Your message has been saved, but our email notification is not available right now. For a faster response, call +254 759 587 277.";
    return NextResponse.json({ ok: true, message, notificationStatus }, { status: 201 });
  } catch (error) {
    console.error("Contact request failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { message: "The contact service is temporarily unavailable. Please call +254 759 587 277." },
      { status: 503 },
    );
  }
}
