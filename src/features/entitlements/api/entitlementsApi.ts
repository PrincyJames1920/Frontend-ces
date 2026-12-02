import { httpRequest } from '../../../shared/api/httpClient';
import type {
  ClientResponse,
  EntitlementSearchParams,
  PagedEntitlementResponse,
} from '../types/entitlement.types';

/**
 * Fetches a paginated, filtered, and sorted list of entitlements from `GET /api/v1/entitlements`.
 */
export function getEntitlements(
  params: EntitlementSearchParams = {},
): Promise<PagedEntitlementResponse> {
  const query = new URLSearchParams();

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.client) {
    query.set('client', params.client);
  }
  if (params.channel) {
    query.set('channel', params.channel);
  }
  if (params.paymentType) {
    query.set('paymentType', params.paymentType);
  }
  if (params.sort) {
    query.set('sort', params.sort);
  }

  query.set('page', String(params.page ?? 0));
  query.set('size', String(params.size ?? 10));

  return httpRequest<PagedEntitlementResponse>(`/api/v1/entitlements?${query.toString()}`);
}

/**
 * Fetches reference client organizations and their channels from `GET /api/v1/ref/clients`.
 */
export function getClients(): Promise<ClientResponse[]> {
  return httpRequest<ClientResponse[]>('/api/v1/ref/clients');
}
