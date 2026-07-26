/**
 * Square returns money as an integer in the smallest currency unit
 * (cents for USD, yen has no subunit, etc). We only seed USD sandbox data
 * for this challenge, but route the formatting through Intl so it's not
 * silently wrong for other currencies.
 */
export function formatMoney(amountInSmallestUnit: number, currency: string): string {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
  });

  // Currencies with no minor unit (JPY, KRW) are already in "whole" units from Square.
  const zeroDecimalCurrencies = new Set(["JPY", "KRW", "VND"]);
  const divisor = zeroDecimalCurrencies.has(currency) ? 1 : 100;

  return formatter.format(amountInSmallestUnit / divisor);
}
