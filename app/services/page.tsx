import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { currencyFromHeaders, currencyPriceRate, formatCurrency } from "@/lib/currency";
import { offers } from "@/lib/offers";

export const metadata: Metadata = {
  title: "Services",
  description: "Fixed-scope websites, web applications, mobile apps, and business automation.",
};

export default async function ServicesPage() {
  const currency = currencyFromHeaders(await headers());
  const priceRate = currencyPriceRate(currency);
  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Services</p>
        <h1>Practical software, scoped around real work.</h1>
        <p>Choose a starting point. We confirm requirements, timeline, and a fixed project quote before delivery.</p>
      </header>
      <div className="grid grid-2 section-compact">
        {offers.map((offer) => (
          <article className="card" key={offer.slug}>
            <h2>{offer.name}</h2>
            <p>{offer.description}</p>
            <p className="price">From <strong>{formatCurrency(offer.price * priceRate, currency)}</strong></p>
            <Link className="text-link" href={`/services/${offer.slug}`}>View scope</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
