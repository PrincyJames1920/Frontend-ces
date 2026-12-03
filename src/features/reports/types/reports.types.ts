export type ReportDateRange = 'today' | '7d' | '30d';

export type ReportEventType = 'CHECK' | 'CREATE' | 'EDIT' | 'SIGN_IN' | 'SIGN_OUT';

/**
 * Filter values applied to `GET /api/v1/reports`. Empty strings mean "not filtered".
 */
export interface ReportFilters {
  dateRange: ReportDateRange;
  client: string;
  account: string;
  eventType: ReportEventType | '';
}

export interface ReportMetrics {
  totalChecks: number;
  allowed: number;
  denied: number;
  allowedRate: number;
  deniedRate: number;
  limitChanges: number;
  activeEntitlements: number;
}

export interface DailyCheck {
  date: string;
  allowedCount: number;
  deniedCount: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  result: string;
  clientId: string | null;
  accountNumber: string | null;
  eventType: ReportEventType;
}

/**
 * Response body of `GET /api/v1/reports`.
 */
export interface ReportResponse {
  metrics: ReportMetrics;
  dailyChecks: DailyCheck[];
  auditLog: AuditLogEntry[];
  auditLogTotalElements: number;
}
