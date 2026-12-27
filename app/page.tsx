import Link from "next/link";
import { headers } from "next/headers";
import { ArrowRight } from "lucide-react";
import { currencyFromHeaders, currencyPriceRate, formatCurrency } from "@/lib/currency";
import { offers } from "@/lib/offers";

export default async function HomePage() {
  const currency = currencyFromHeaders(await headers());
  const priceRate = currencyPriceRate(currency);
  const bookingUrl = process.env.BOOKING_URL ?? "tel:+254759587277";

  return (
    <>
      <section className="shell hero">
        <p className="eyebrow">Software and automation for growing businesses</p>
        <h1>
          We automate the busywork that slows your business down.
          <span> Fixed price. Live in weeks.</span>
        </h1>
        <p className="lede">
          Get a clear scope, a fixed estimate, and a practical delivery plan for the
          work your team should not have to repeat.
        </p>
        <div className="hero-actions">
          <a className="button" href={bookingUrl}>
            Book a call <ArrowRight size={18} aria-hidden="true" />
          </a>
          <Link className="button button-secondary" href="/estimate">
            Estimate your project
          </Link>
        </div>
      </section>

      <section className="shell section" aria-labelledby="offers-title">
        <div className="section-heading">
          <p className="eyebrow">Clear starting prices</p>
          <h2 id="offers-title">Build what your business needs next.</h2>
          <p>Every engagement starts with a defined scope. Final quotes are confirmed before work begins.</p>
        </div>
        <div className="grid grid-2">
          {offers.map((offer) => (
            <article className="card" key={offer.slug}>
              <h3>{offer.name}</h3>
              <p>{offer.description}</p>
              <p className="price">
                From <strong>{formatCurrency(offer.price * priceRate, currency)}</strong>
              </p>
              <Link className="text-link" href={`/services/${offer.slug}`}>
                Explore this service <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="shell section section-compact">
        <div className="panel callout">
          <div>
            <p className="eyebrow">Start with the estimate</p>
            <h2>Know the likely range before you book.</h2>
            <p className="lede">Answer a few short questions. We will follow up with the next useful step.</p>
          </div>
          <Link className="button" href="/estimate">Get a project estimate</Link>
        </div>
      </section>
    </>
  );
}
