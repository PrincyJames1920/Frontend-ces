/**
 * Supported payment rail identifiers.
 */
export type PaymentType = 'RTP' | (string & {});

/**
 * Allowed server-side sort fields for `GET /api/v1/entitlements`.
 */
export type EntitlementSortField =
  | 'client'
  | 'accountNumber'
  | 'channel'
  | 'productEligibility'
  | 'paymentType'
  | 'perTxnLimit'
  | 'dailyLimit'
  | 'deploymentId';

/**
 * Sort direction for directory columns.
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Entitlement record returned by `/api/v1/entitlements`.
 */
export interface EntitlementResponse {
  id: string;
  client: string;
  accountNumber: string;
  channel: string;
  productEligibility: string[];
  paymentType: PaymentType;
  perTxnLimit: number;
  dailyLimit: number;
  deploymentId: string | null;
}

/**
 * Paginated directory response returned by `GET /api/v1/entitlements`.
 */
export interface PagedEntitlementResponse {
  content: EntitlementResponse[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

/**
 * Client reference organization and its originating channels from `GET /api/v1/ref/clients`.
 */
export interface ClientResponse {
  clientId: string;
  clientName: string;
  channels: string[];
}

/**
 * Query parameters for `GET /api/v1/entitlements`.
 */
export interface EntitlementSearchParams {
  search?: string;
  client?: string;
  channel?: string;
  paymentType?: string;
  sort?: string;
  page?: number;
  size?: number;
}
