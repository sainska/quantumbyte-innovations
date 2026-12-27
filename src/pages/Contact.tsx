import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SkipToContent from "@/components/SkipToContent";
import { Button } from "@/components/ui/button";
import { Github, Phone, ArrowUpRight } from "lucide-react";

const githubUrl = "https://github.com/sainska/quantumbyte-innovations";

const contactOptions = [
  {
    icon: Github,
    title: "GitHub",
    details: "github.com/sainska/quantumbyte-innovations",
    href: githubUrl,
    subtext: "Visit our project page",
    external: true,
  },
  {
    icon: Phone,
    title: "Call Us",
    details: "+254 759 587 277",
    href: "tel:+254759587277",
    subtext: "Tap to call",
    external: false,
  },
];

const Contact = () => (
  <>
    <SkipToContent />
    <main id="main-content" className="min-h-screen bg-background overflow-x-hidden">
      <Navbar />

      <section className="pt-32 pb-20 relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Github className="w-4 h-4" /> Get in Touch
            </span>
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight">
              Let's Build Something
              <span className="quantum-gradient-text block">Extraordinary Together</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Visit our GitHub project page or call us to discuss your next project.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {contactOptions.map((option) => (
              <a
                key={option.title}
                href={option.href}
                target={option.external ? "_blank" : undefined}
                rel={option.external ? "noreferrer" : undefined}
                className="glass-card rounded-2xl p-8 text-center hover:border-primary/40 transition-all duration-300 group"
              >
                <div className="w-14 h-14 rounded-xl quantum-gradient flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg group-hover:shadow-primary/30 transition-shadow">
                  <option.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h2 className="font-display font-semibold text-foreground mb-2">{option.title}</h2>
                <p className="text-foreground font-medium break-words">{option.details}</p>
                <p className="text-muted-foreground text-sm mt-1">{option.subtext}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-card/30">
        <div className="container mx-auto px-6">
          <div className="glass-card rounded-3xl p-12 text-center quantum-border max-w-4xl mx-auto">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
              Explore the project or get in touch by phone.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg">
                <a href={githubUrl} target="_blank" rel="noreferrer">
                  Open GitHub <ArrowUpRight className="w-4 h-4 ml-2" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href="tel:+254759587277">Call +254 759 587 277</a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  </>
);

export default Contact;
