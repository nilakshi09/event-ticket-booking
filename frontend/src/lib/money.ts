/** Amounts travel as whole paise (₹1 = 100 paise); rupees exist only at the UI edges. */

const RUPEES_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Parses rupee text typed by a person ("499", "499.5", "499.50") into paise.
 * Works on the digits directly instead of multiplying a float by 100, which can be off
 * by one paisa for values like 4.35. Returns null for anything that isn't a plain amount.
 */
export function rupeesToPaise(input: string): number | null {
  const match = RUPEES_PATTERN.exec(input.trim());
  if (!match) return null;

  const [, rupees, fraction = ''] = match;
  return Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
}

/** Paise as a rupee string for a form field, e.g. 49900 -> "499.00". */
export function paiseToRupeesInput(paise: number): string {
  const rupees = Math.floor(paise / 100);
  const remainder = String(paise % 100).padStart(2, '0');
  return `${rupees}.${remainder}`;
}

const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

/** A price for display: "₹1,50,000.00" (Indian grouping), or "Free" for 0. */
export function formatPrice(paise: number): string {
  return paise === 0 ? 'Free' : rupeeFormatter.format(paise / 100);
}
