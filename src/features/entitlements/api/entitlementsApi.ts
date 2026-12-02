import { httpRequest } from '../../../shared/api/httpClient';
import type {
  ClientResponse,
  CreateEntitlementRequest,
  DeploymentResponse,
  EntitlementResponse,
  EntitlementSearchParams,
  PagedEntitlementResponse,
  UpdateEntitlementRequest,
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

/**
 * Fetches available deployment targets from `GET /api/v1/ref/deployments`.
 * Returns array with synthetic "None" option (deploymentId: null) prepended.
 */
export async function getDeployments(): Promise<DeploymentResponse[]> {
  const deployments = await httpRequest<DeploymentResponse[]>('/api/v1/ref/deployments');
  return [{ deploymentId: null, name: 'None' }, ...deployments];
}

/**
 * Fetches a single entitlement by ID from `GET /api/v1/entitlements/{id}`.
 */
export function getEntitlementById(id: string, signal?: AbortSignal): Promise<EntitlementResponse> {
  return httpRequest<EntitlementResponse>(`/api/v1/entitlements/${encodeURIComponent(id)}`, {
    signal,
  });
}

/**
 * Creates a new entitlement via `POST /api/v1/entitlements`.
 * Request body must include client, accountNumber, channel, productEligibility, paymentType, perTxnLimit, dailyLimit, and optional deploymentId.
 */
export function createEntitlement(data: CreateEntitlementRequest): Promise<EntitlementResponse> {
  return httpRequest<EntitlementResponse>('/api/v1/entitlements', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * Updates an existing entitlement via `PUT /api/v1/entitlements/{id}`.
 * Request body must include ONLY mutable fields: channel, productEligibility, perTxnLimit, dailyLimit, deploymentId.
 * Excludes: client, accountNumber, paymentType.
 */
export function updateEntitlement(
  id: string,
  data: UpdateEntitlementRequest,
): Promise<EntitlementResponse> {
  return httpRequest<EntitlementResponse>(`/api/v1/entitlements/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}
