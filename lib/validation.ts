import { z } from "zod";

export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(24),
  company: z.string().trim().max(120).optional().default(""),
  projectType: z.enum(["website", "web-app", "mobile-app", "automation"]),
  addonCodes: z.array(z.enum(["login", "payments", "ai-feature", "admin"])).max(4),
  rush: z.boolean(),
  budget: z.number().int().min(0).max(100_000_000),
  startsWithin30Days: z.boolean(),
  decisionMaker: z.boolean(),
  businessSize: z.enum(["micro", "small", "midsize", "enterprise"]),
  currency: z.string().regex(/^[A-Z]{3}$/),
  consent: z.literal(true),
});

export const contactInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(10).max(5000),
  consent: z.literal(true),
});

export const leadStatusSchema = z.enum([
  "new",
  "contacted",
  "qualified",
  "won",
  "lost",
]);
