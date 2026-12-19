/**
 * LUMEN Plus plans (D-32), approved by the owner: 4.99 € a month or 39.99 € a year (a third
 * cheaper), both with 7 free days. The stores set the real price in each country; these are
 * the euro prices shown until purchases open.
 */
export interface Plan {
  id: 'monthly' | 'yearly';
  /** Price in euro cents. */
  price: number;
  /** For the yearly plan: what it costs per month, in euro cents. */
  perMonth?: number;
  /** For the yearly plan: how much cheaper than twelve months, in whole percent. */
  savingPercent?: number;
}

const MONTHLY = 499;
const YEARLY = 3999;

export const PLANS: readonly Plan[] = [
  {
    id: 'yearly',
    price: YEARLY,
    perMonth: Math.round(YEARLY / 12),
    savingPercent: Math.round((1 - YEARLY / (MONTHLY * 12)) * 100),
  },
  { id: 'monthly', price: MONTHLY },
];

/** "39,99 €" in Spanish, "€39.99" in English. */
export function formatPlanPrice(cents: number, language: string): string {
  return new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' }).format(
    cents / 100,
  );
}
