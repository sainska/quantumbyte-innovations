import Link from "next/link";
import BrandLogo from "@/components/brand-logo";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div>
          <BrandLogo />
          <p>Practical software and automation for growing businesses.</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link href="/privacy">Privacy</Link>
          <Link href="/contact">Contact</Link>
          <a href="tel:+254759587277">+254 759 587 277</a>
          <a href="https://github.com/sainska/quantumbyte-innovations" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </nav>
        <small>© {new Date().getFullYear()} QuantumByte Innovations</small>
      </div>
    </footer>
  );
}
