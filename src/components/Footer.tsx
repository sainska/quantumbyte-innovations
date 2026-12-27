import { Github, Phone } from "lucide-react";
import { Link } from "react-router-dom";

const githubUrl = "https://github.com/sainska/quantumbyte-innovations";

const footerLinks = {
  services: [
    { label: "Custom Software", href: "/#services" },
    { label: "Mobile Development", href: "/#services" },
    { label: "Cloud Solutions", href: "/#services" },
    { label: "Data & Analytics", href: "/#services" },
    { label: "Consulting", href: "/#services" },
  ],
  company: [
    { label: "About Us", href: "/about" },
    { label: "Case Studies", href: "/#work" },
    { label: "Contact", href: "/contact" },
  ],
  resources: [{ label: "GitHub Repository", href: githubUrl }],
};

const Footer = () => (
  <footer id="about" className="bg-quantum-dark border-t border-border/30 pt-16 pb-8">
    <div className="container mx-auto px-6">
      <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
        <div className="lg:col-span-2">
          <Link to="/" className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg quantum-gradient flex items-center justify-center">
              <span className="font-display font-bold text-primary-foreground text-lg">Q</span>
            </div>
            <span className="font-display font-bold text-foreground text-lg">
              QuantumByte <span className="font-light text-muted-foreground">Innovations</span>
            </span>
          </Link>
          <p className="text-muted-foreground mb-6 max-w-sm leading-relaxed">
            Building software solutions that empower businesses to innovate and scale.
          </p>
          <div className="space-y-3">
            <a
              href={githubUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 text-muted-foreground hover:text-primary transition-colors"
            >
              <Github className="w-4 h-4 text-primary" />
              GitHub Project
            </a>
            <a
              href="tel:+254759587277"
              className="flex items-center gap-3 text-muted-foreground hover:text-primary transition-colors"
            >
              <Phone className="w-4 h-4 text-primary" />
              +254 759 587 277
            </a>
          </div>
        </div>

        {Object.entries(footerLinks).map(([category, links]) => (
          <div key={category}>
            <h2 className="font-display font-semibold text-foreground mb-4 capitalize">{category}</h2>
            <ul className="space-y-3">
              {links.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith("/") ? (
                    <Link to={link.href} className="text-muted-foreground hover:text-primary transition-colors">
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted-foreground hover:text-primary transition-colors"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="pt-8 border-t border-border/30 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} QuantumByte Innovations. All rights reserved.
        </p>
        <a
          href={githubUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Visit QuantumByte Innovations on GitHub"
          className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-all"
        >
          <Github className="w-5 h-5" />
        </a>
      </div>
    </div>
  </footer>
);

export default Footer;
