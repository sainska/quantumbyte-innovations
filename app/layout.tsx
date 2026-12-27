import type { Metadata, Viewport } from "next";
import "./globals.css";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import { getSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "QuantumByte Innovations | Practical Software & Automation",
    template: "%s | QuantumByte Innovations",
  },
  description:
    "We automate the busywork that slows your business down. Fixed price. Live in weeks.",
  applicationName: "QuantumByte Innovations",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "QuantumByte Innovations",
    title: "QuantumByte Innovations | Practical Software & Automation",
    description:
      "We automate the busywork that slows your business down. Fixed price. Live in weeks.",
  },
  twitter: {
    card: "summary",
    title: "QuantumByte Innovations | Practical Software & Automation",
    description:
      "We automate the busywork that slows your business down. Fixed price. Live in weeks.",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1020",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
