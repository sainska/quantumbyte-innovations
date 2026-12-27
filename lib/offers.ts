export const offers = [
  {
    slug: "website",
    name: "Business website",
    price: 1000,
    description: "A fast, accessible website built around a clear path to contact.",
    scope: ["Responsive page system", "Contact journey", "Search metadata"],
  },
  {
    slug: "web-app",
    name: "Web application",
    price: 4000,
    description: "A custom browser-based tool for the work your team needs to get done.",
    scope: ["Workflow mapping", "Secure application foundation", "Launch support"],
  },
  {
    slug: "mobile-app",
    name: "Mobile application",
    price: 6000,
    description: "A focused mobile experience for customers or internal teams.",
    scope: ["Product discovery", "iOS and Android planning", "Release preparation"],
  },
  {
    slug: "automation",
    name: "Business automation",
    price: 2500,
    description: "Connect repetitive work across the tools your business already uses.",
    scope: ["Process review", "Integration plan", "Monitoring handoff"],
  },
] as const;

export type ProjectType = (typeof offers)[number]["slug"];

export const addons = [
  { code: "login", name: "User login", price: 500 },
  { code: "payments", name: "Payment integration", price: 800 },
  { code: "ai-feature", name: "AI feature", price: 1500 },
  { code: "admin", name: "Admin area", price: 1000 },
] as const;

export type AddonCode = (typeof addons)[number]["code"];

export function getOffer(slug: string) {
  return offers.find((offer) => offer.slug === slug);
}
