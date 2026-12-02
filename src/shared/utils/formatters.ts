/**
 * Formats a numeric USD amount with thousands separators, omitting zero cents
 * and displaying two decimal places when non-zero cents are present (AD-3, UI-04).
 *
 * @param amount Monetary value in US dollars.
 * @returns Formatted currency string (e.g. `"$25,000"`, `"$25,000.50"`).
 */
export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '$0';
  }
  const cents = Math.round(amount * 100);
  const hasCents = cents % 100 !== 0;
  const normalized = cents === 0 ? 0 : cents / 100;

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(normalized);
}
