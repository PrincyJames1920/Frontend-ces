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
 * Request DTO for creating an entitlement. `client` is the canonical client name
 * from the reference data, not its frontend-only `clientId`.
 * Maps to backend CreateEntitlementRequest.
 */
export interface CreateEntitlementRequest {
  client: string;
  accountNumber: string;
  channel: string;
  productEligibility: string[];
  paymentType: PaymentType;
  perTxnLimit: number;
  dailyLimit: number;
  deploymentId?: string;
}

/**
 * Request DTO for updating an existing entitlement with mutable fields only.
 * Maps to backend UpdateEntitlementRequest.
 * Excludes: client, accountNumber, paymentType.
 */
export interface UpdateEntitlementRequest {
  channel?: string;
  productEligibility?: string[];
  perTxnLimit?: number;
  dailyLimit?: number;
  deploymentId?: string;
}

/**
 * Entitlement record returned by `/api/v1/entitlements` and `/api/v1/entitlements/{id}`.
 * The backend's `client` value is the canonical client name; it is not the reference
 * data's frontend-only `clientId`.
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
  clientId?: string;
  clientName?: string;
  channels: string[];
}

/**
 * Deployment target reference returned by `GET /api/v1/ref/deployments`.
 */
export interface DeploymentResponse {
  deploymentId: string | null;
  name: string;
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
