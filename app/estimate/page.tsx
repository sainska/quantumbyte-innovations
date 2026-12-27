import type { Metadata } from "next";
import { headers } from "next/headers";
import EstimatorForm from "@/components/estimator-form";
import { currencyFractionDigits, currencyFromHeaders, currencyPriceRate } from "@/lib/currency";

export const metadata: Metadata = {
  title: "Project estimate",
  description: "Get a planning estimate for a website, application, or business automation project.",
};

type Props = {
  searchParams: Promise<{ project?: string }>;
};

export default async function EstimatePage({ searchParams }: Props) {
  const requestHeaders = await headers();
  const locale =
    requestHeaders.get("accept-language")?.split(",")[0]?.split(";")[0] ?? "en-KE";
  const currency = currencyFromHeaders(requestHeaders);
  const priceRate = currencyPriceRate(currency);
  const fractionDigits = currencyFractionDigits(currency);
  const query = await searchParams;

  return (
    <section className="shell">
      <header className="page-heading">
        <p className="eyebrow">Project estimator</p>
        <h1>A useful range, before a call.</h1>
        <p>Four short steps. Your estimate is saved only when you submit your project details.</p>
      </header>
      <div className="section-compact estimator-shell">
        <EstimatorForm currency={currency} locale={locale} priceRate={priceRate} fractionDigits={fractionDigits} initialProject={query.project} />
      </div>
    </section>
  );
}
