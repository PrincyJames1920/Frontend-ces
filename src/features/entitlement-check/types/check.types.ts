/** Stable reason codes returned by the check endpoint. */
export type CheckReason =
  | 'NO_ENTITLEMENT'
  | 'NOT_ELIGIBLE'
  | 'EXCEEDS_PER_TXN_LIMIT'
  | 'EXCEEDS_DAILY_LIMIT'
  | 'ALLOWED'
  | 'SYSTEM_ERROR';

/** Request body for an RTP entitlement check. */
export interface CheckEntitlementRequest {
  accountNumber: string;
  channel: string;
  paymentType: 'RTP';
  amount: number;
}

/** Completed decision returned by the check endpoint. */
export interface CheckEntitlementResponse {
  allowed: boolean;
  /** This is the reason code, not the display message. */
  reason: CheckReason;
  message: string;
}

/** Context of the entitlement whose Check action opened the modal. */
export interface CheckEntitlementTarget {
  accountNumber: string;
  paymentType: string;
  channel: string;
}
