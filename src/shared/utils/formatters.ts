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

const auditTimestampFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Formats an ISO-8601 instant as local time in `MMM d, HH:mm` (e.g. `"Dec 3, 14:05"`).
 * Unparseable input is returned unchanged.
 *
 * @param iso ISO-8601 timestamp from the audit log.
 * @returns Local date and time string for display.
 */
export function formatAuditTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return auditTimestampFormatter.format(date);
}
