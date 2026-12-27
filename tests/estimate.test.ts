import assert from "node:assert/strict";
import test from "node:test";
import { calculateEstimate, calculateLeadScore, routeLeadByScore } from "../lib/estimate.ts";

test("estimate applies add-ons, rush multiplier, and planning range", () => {
  const estimate = calculateEstimate({
    projectType: "website",
    addonCodes: ["login"],
    rush: true,
  });

  assert.equal(estimate.baseAmount, 1000);
  assert.equal(estimate.addonsAmount, 500);
  assert.equal(estimate.total, 1875);
  assert.equal(estimate.low, 1687.5);
  assert.equal(estimate.high, 2437.5);
});

test("estimate converts configured currency prices before calculating range", () => {
  const estimate = calculateEstimate({
    projectType: "automation",
    addonCodes: ["payments"],
    rush: false,
  }, 0.01);

  assert.equal(estimate.baseAmount, 25);
  assert.equal(estimate.addonsAmount, 8);
  assert.equal(estimate.total, 33);
  assert.equal(estimate.low, 29.7);
  assert.equal(estimate.high, 42.9);
});

test("estimate rounds prices to the enabled currency's minor unit", () => {
  const estimate = calculateEstimate({
    projectType: "website",
    addonCodes: [],
    rush: false,
  }, 0.0014, 0);

  assert.equal(estimate.total, 1);
  assert.equal(estimate.low, 1);
  assert.equal(estimate.high, 1);
});

test("lead scoring follows the budget, timing, decision-maker, and target-market thresholds", () => {
  assert.equal(calculateLeadScore({
    budget: 2500,
    startsWithin30Days: true,
    decisionMaker: true,
    businessSize: "small",
  }), 100);
  assert.equal(calculateLeadScore({
    budget: 2499,
    startsWithin30Days: false,
    decisionMaker: false,
    businessSize: "micro",
  }), 0);
});

test("lead routing uses the documented score bands", () => {
  assert.equal(routeLeadByScore(70), "founder");
  assert.equal(routeLeadByScore(40), "booking");
  assert.equal(routeLeadByScore(39), "guide");
});
