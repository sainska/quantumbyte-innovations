import { NextRequest, NextResponse } from "next/server";
import { routeLeadEmail } from "@/lib/email";
import { currencyFractionDigits, currencyFromHeaders, currencyPriceRate, isSupportedCurrency, toMinorUnits } from "@/lib/currency";
import { calculateEstimate, calculateLeadScore, routeLeadByScore } from "@/lib/estimate";
import { hasSameOrigin, readJson } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { addons, offers } from "@/lib/offers";
import { createAdminClient } from "@/lib/supabase/admin";
import { leadInputSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ message: "Request origin was not accepted." }, { status: 403 });
  }

  try {
    if (!(await enforceRateLimit(request, "lead"))) {
      return NextResponse.json(
        { message: "Too many estimate requests were submitted. Please try again later." },
        { status: 429 },
      );
    }

    const parsed = leadInputSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Check the project details and required contact fields, then try again." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    if (!isSupportedCurrency(input.currency)) {
      return NextResponse.json(
        { message: `Estimates are currently available in ${currencyFromHeaders(request.headers)}.` },
        { status: 400 },
      );
    }

    const priceRate = currencyPriceRate(input.currency);
    const fractionDigits = currencyFractionDigits(input.currency);
    const estimate = calculateEstimate({
      projectType: input.projectType,
      addonCodes: input.addonCodes,
      rush: input.rush,
    }, priceRate, fractionDigits);
    const score = calculateLeadScore({
      budget: input.budget / priceRate,
      startsWithin30Days: input.startsWithin30Days,
      decisionMaker: input.decisionMaker,
      businessSize: input.businessSize,
    });
    const targetNiche = input.businessSize === "small" || input.businessSize === "midsize";
    const minor = (amount: number) => toMinorUnits(amount, input.currency);
    const offer = offers.find((item) => item.slug === input.projectType)!;
    const selectedAddons = addons
      .filter((addon) => input.addonCodes.includes(addon.code))
      .map((addon) => ({
        code: addon.code,
        label: addon.name,
        amount_minor: minor(addon.price * priceRate),
      }));

    const admin = createAdminClient();
    const { data: leadId, error: saveError } = await admin.rpc("handle_new_lead", {
      p_lead: {
        name: input.name,
        email: input.email.toLowerCase(),
        phone: input.phone,
        company: input.company,
        business_size: input.businessSize,
        budget: input.budget,
        currency: input.currency,
        starts_within_30_days: input.startsWithin30Days,
        decision_maker: input.decisionMaker,
        target_niche: targetNiche,
        score,
      },
      p_quote: {
        project_type: input.projectType,
        currency: input.currency,
        base_amount_minor: minor(estimate.baseAmount),
        addons_amount_minor: minor(estimate.addonsAmount),
        rush: input.rush,
        total_amount_minor: minor(estimate.total),
        estimate_low_minor: minor(estimate.low),
        estimate_high_minor: minor(estimate.high),
      },
      p_addons: selectedAddons,
    });

    if (saveError || !leadId) {
      console.error("Estimate could not be saved", { code: saveError?.code });
      return NextResponse.json(
        { message: "We could not save your request. Please try again or call +254 759 587 277." },
        { status: 503 },
      );
    }

    let notificationStatus: "sent" | "failed" | "not_configured";
    try {
      notificationStatus = await routeLeadEmail({
        id: leadId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        businessSize: input.businessSize,
        budget: input.budget,
        currency: input.currency,
        score,
        estimateLow: estimate.low,
        estimateHigh: estimate.high,
        projectName: offer.name,
      });
    } catch (error) {
      console.error("Lead routing email failed", error instanceof Error ? error.message : "Unknown error");
      notificationStatus = "failed";
    }

    const { error: updateError } = await admin
      .from("leads")
      .update({ email_status: notificationStatus })
      .eq("id", leadId);
    if (updateError) {
      console.error("Lead email status could not be recorded", { leadId, code: updateError.code });
    }

    const message =
      notificationStatus === "sent"
        ? routeLeadByScore(score) === "founder"
          ? "Your request is saved. We will follow up using the contact details you provided."
          : "Your request is saved. Check your email for the next step."
        : "Your request is saved, but automatic email follow-up is unavailable. For a faster response, call +254 759 587 277.";

    return NextResponse.json(
      { ok: true, message, notificationStatus },
      { status: 201 },
    );
  } catch (error) {
    console.error("Estimate submission failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { message: "The estimate service is temporarily unavailable. Please call +254 759 587 277." },
      { status: 503 },
    );
  }
}
