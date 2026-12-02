import { httpRequest } from '../../../shared/api/httpClient';
import type { CheckEntitlementRequest, CheckEntitlementResponse } from '../types/check.types';

/** Sends a simulation through the shared authenticated HTTP client. */
export function checkEntitlement(
  input: CheckEntitlementRequest,
  signal: AbortSignal,
): Promise<CheckEntitlementResponse> {
  return httpRequest<CheckEntitlementResponse>('/api/v1/entitlements/check', {
    method: 'POST',
    headers: { 'X-Correlation-Id': crypto.randomUUID() },
    body: JSON.stringify(input),
    signal,
  });
}
