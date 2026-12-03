import { describe, expect, it } from 'vitest';
import { formatAuditTimestamp, formatCurrency } from './formatters';

describe('formatAuditTimestamp (US-010, AC-099)', () => {
  it('formats an ISO instant as local MMM d, HH:mm', () => {
    const iso = new Date(2026, 11, 3, 14, 5).toISOString();
    expect(formatAuditTimestamp(iso)).toBe('Dec 3, 14:05');
  });

  it('uses 24-hour time at midnight and returns unparseable input unchanged', () => {
    expect(formatAuditTimestamp(new Date(2026, 0, 9, 0, 7).toISOString())).toBe('Jan 9, 00:07');
    expect(formatAuditTimestamp('not-a-date')).toBe('not-a-date');
  });
});

describe('formatCurrency (AD-3, UI-04, US-004)', () => {
  it('formats whole dollar amounts with thousands separators and no zero cents', () => {
    expect(formatCurrency(25000)).toBe('$25,000');
    expect(formatCurrency(250000)).toBe('$250,000');
    expect(formatCurrency(2500)).toBe('$2,500');
    expect(formatCurrency(0)).toBe('$0');
  });

  it('formats fractional dollar amounts with two decimal places', () => {
    expect(formatCurrency(25000.5)).toBe('$25,000.50');
    expect(formatCurrency(2500.05)).toBe('$2,500.05');
  });

  it('returns $0 for non-finite inputs and negative zero-rounding values', () => {
    expect(formatCurrency(Number.NaN)).toBe('$0');
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('$0');
    expect(formatCurrency(-0.001)).toBe('$0');
  });
});
