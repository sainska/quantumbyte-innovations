const regionCurrencies: Record<string, string> = {
  KE: "KES",
  NG: "NGN",
  GH: "GHS",
  ZA: "ZAR",
  RW: "RWF",
  CI: "XOF",
  EG: "EGP",
  US: "USD",
  GB: "GBP",
  DE: "EUR",
  FR: "EUR",
  IE: "EUR",
  NL: "EUR",
};

const validCurrencyCode = /^[A-Z]{3}$/;
type HeaderReader = { get(name: string): string | null };

export function configuredCurrencies(): string[] {
  const defaultValue = defaultCurrency();
  const configured = process.env.PAYSTACK_CURRENCIES?.split(",")
    .map((currency) => currency.trim().toUpperCase())
    .filter((currency) => validCurrencyCode.test(currency));
  const currencies = configured?.length ? configured : [defaultValue];
  const enabled = [...new Set([defaultValue, ...currencies])];
  enabled.forEach(currencyPriceRate);
  return enabled;
}

export function defaultCurrency(): string {
  const currency = (process.env.PAYSTACK_DEFAULT_CURRENCY ?? "KES").toUpperCase();
  if (!validCurrencyCode.test(currency)) {
    throw new Error("PAYSTACK_DEFAULT_CURRENCY must be a three-letter currency code.");
  }
  return currency;
}

export function currencyPriceRate(currency: string): number {
  const normalized = currency.toUpperCase();
  if (normalized === defaultCurrency()) return 1;
  const rates = process.env.PAYSTACK_CURRENCY_RATES?.split(",") ?? [];
  const entry = rates.find((item) => item.trim().toUpperCase().startsWith(`${normalized}:`));
  const rate = Number(entry?.split(":")[1]);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error(
      `Set PAYSTACK_CURRENCY_RATES with a valid ${normalized} rate before enabling that currency.`,
    );
  }
  const smallestCharge = Math.round(
    1000 * rate * 10 ** currencyFractionDigits(normalized),
  );
  if (smallestCharge < 1) {
    throw new Error(`The ${normalized} rate is too small to price the lowest service.`);
  }
  return rate;
}

function countryFromAcceptLanguage(value: string | null): string | undefined {
  if (!value) return undefined;
  for (const language of value.split(",")) {
    const tag = language.split(";")[0]?.trim();
    const region = tag?.match(/^[a-z]{2,3}-([a-z]{2})$/i)?.[1]?.toUpperCase();
    if (region && regionCurrencies[region]) return region;
  }
  return undefined;
}

export function currencyFromHeaders(headers: HeaderReader): string {
  const defaultValue = defaultCurrency();
  const allowed = configuredCurrencies();
  const countryHeader = headers.get("x-vercel-ip-country")?.toUpperCase();
  const country =
    (countryHeader && regionCurrencies[countryHeader] ? countryHeader : undefined) ??
    countryFromAcceptLanguage(headers.get("accept-language"));
  const preferred = country ? regionCurrencies[country] : undefined;
  return preferred && allowed.includes(preferred) ? preferred : defaultValue;
}

export function isSupportedCurrency(value: string): boolean {
  return configuredCurrencies().includes(value.toUpperCase());
}

export function formatCurrency(amount: number, currency: string, locale = "en-KE"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

export function currencyFractionDigits(currency: string): number {
  const fractionDigits = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;
  if (fractionDigits === undefined) {
    throw new Error(`Fraction digits could not be determined for ${currency}.`);
  }
  return fractionDigits;
}

export function toMinorUnits(amount: number, currency: string): number {
  const multiplier = 10 ** currencyFractionDigits(currency);
  return Math.round(amount * multiplier);
}

export function fromMinorUnits(amount: number, currency: string): number {
  const divisor = 10 ** currencyFractionDigits(currency);
  return amount / divisor;
}
