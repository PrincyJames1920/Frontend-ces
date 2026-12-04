import { httpRequest } from '../../../shared/api/httpClient';
import type { ReportResponse } from '../types/reports.types';

/**
 * Fetches the Audit & Reports dataset from `GET /api/v1/reports` with no query string.
 * Filters and paging are not sent yet; the endpoint is still static for this screen.
 */
export function getReports(): Promise<ReportResponse> {
  return httpRequest<ReportResponse>('/api/v1/reports');
}
