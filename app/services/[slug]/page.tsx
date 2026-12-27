import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { currencyFromHeaders, currencyPriceRate, formatCurrency } from "@/lib/currency";
import { getOffer, offers } from "@/lib/offers";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return offers.map((offer) => ({ slug: offer.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const offer = getOffer(slug);
  if (!offer) return { title: "Service not found" };
  return {
    title: offer.name,
    description: offer.description,
  };
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;
  const offer = getOffer(slug);
  if (!offer) notFound();
  const currency = currencyFromHeaders(await headers());
  const priceRate = currencyPriceRate(currency);

  return (
    <article className="shell">
      <header className="page-heading">
        <p className="eyebrow">Service</p>
        <h1>{offer.name}</h1>
        <p>{offer.description}</p>
      </header>
      <div className="grid grid-2 section-compact">
        <section className="card" aria-labelledby="scope-heading">
          <h2 id="scope-heading">Starting scope</h2>
          <ul className="list-checks">
            {offer.scope.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section className="card" aria-labelledby="investment-heading">
          <h2 id="investment-heading">Starting investment</h2>
          <p className="price"><strong>{formatCurrency(offer.price * priceRate, currency)}</strong></p>
          <p>Final price is confirmed after scope review. The estimate is not a binding offer.</p>
          <div className="inline-actions">
            <Link className="button" href={`/estimate?project=${offer.slug}`}>Estimate this project</Link>
            <Link className="button button-secondary" href="/contact">Ask a question</Link>
          </div>
        </section>
      </div>
    </article>
  );
}
