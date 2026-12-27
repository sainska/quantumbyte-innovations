import { addons, offers, type AddonCode, type ProjectType } from "./offers.ts";

export type EstimateInput = {
  projectType: ProjectType;
  addonCodes: AddonCode[];
  rush: boolean;
};

export function calculateEstimate(input: EstimateInput, priceRate = 1, fractionDigits = 2) {
  if (!Number.isFinite(priceRate) || priceRate <= 0 || !Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 3) {
    throw new Error("A valid currency price rate is required.");
  }
  const offer = offers.find((item) => item.slug === input.projectType);
  if (!offer) throw new Error("Select a valid project type.");

  const selectedAddons = addons.filter((addon) => input.addonCodes.includes(addon.code));
  if (selectedAddons.length !== new Set(input.addonCodes).size) {
    throw new Error("One or more selected add-ons are not available.");
  }

  const precision = 10 ** fractionDigits;
  const roundPrice = (amount: number) => Math.round(amount * precision) / precision;
  const convertPrice = (amount: number) => roundPrice(amount * priceRate);
  const baseAmount = convertPrice(offer.price);
  const addonAmounts = selectedAddons.map((addon) => convertPrice(addon.price));
  const addonsAmount = addonAmounts.reduce((sum, amount) => sum + amount, 0);
  const base = baseAmount + addonsAmount;
  const total = input.rush ? roundPrice(base * 1.25) : base;

  return {
    baseAmount,
    addonsAmount,
    rush: input.rush,
    total,
    low: roundPrice(total * 0.9),
    high: roundPrice(total * 1.3),
    selectedAddons: selectedAddons.map((addon, index) => ({
      ...addon,
      price: addonAmounts[index]!,
    })),
  };
}

export type LeadScoreInput = {
  budget: number;
  startsWithin30Days: boolean;
  decisionMaker: boolean;
  businessSize: "micro" | "small" | "midsize" | "enterprise";
};

export function calculateLeadScore(input: LeadScoreInput): number {
  return (
    (input.budget >= 2500 ? 40 : 0) +
    (input.startsWithin30Days ? 30 : 0) +
    (input.decisionMaker ? 20 : 0) +
    (input.businessSize === "small" || input.businessSize === "midsize" ? 10 : 0)
  );
}

export function routeLeadByScore(score: number): "founder" | "booking" | "guide" {
  if (score >= 70) return "founder";
  if (score >= 40) return "booking";
  return "guide";
}
