// Money helpers. Amounts are integer cents. Percentages are applied with half-up rounding to the cent.

/** Apply a rate expressed in basis points (1% = 100 bp) to an amount in cents, rounding half-up. */
export function applyBp(cents: number, bp: number): number {
  // Integer arithmetic: cents*bp is exact for realistic prices; half-up via floor(x + 0.5) on the exact rational.
  const num = cents * bp;
  const q = Math.floor(num / 10000);
  const r = num - q * 10000;
  return r * 2 >= 10000 ? q + 1 : q;
}

/** Format cents as pt-PT currency, e.g. 10500 -> "105,00 €", 123456 -> "1234,56 €" with space grouping above 9999. */
export function eur(cents: number): string {
  const neg = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const int = Math.floor(abs / 100);
  const dec = String(abs % 100).padStart(2, '0');
  let intStr = String(int);
  // pt-PT groups thousands with a space (only from 5 digits up, per the Portuguese style guide "1234" / "12 345").
  if (intStr.length > 4) intStr = intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${neg ? '−' : ''}${intStr},${dec} €`;
}

/** Parse a pt-PT or plain euro string ("100", "100,5", "100.50") into cents. Returns NaN when invalid. */
export function parseEur(s: string): number {
  const t = s.trim().replace(/\s|€/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return NaN;
  return Math.round(parseFloat(t) * 100);
}

export const euros = (n: number) => Math.round(n * 100);
