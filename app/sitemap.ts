import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

const publicPaths = [
  "",
  "/services",
  "/services/website",
  "/services/web-app",
  "/services/mobile-app",
  "/services/automation",
  "/work",
  "/about",
  "/contact",
  "/privacy",
  "/estimate",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({
    url: new URL(path, getSiteUrl()).toString(),
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
