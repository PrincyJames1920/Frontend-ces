import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getReports } from '../api/reportsApi';
import type { ReportFilters } from '../types/reports.types';

export const DEFAULT_REPORT_FILTERS: ReportFilters = {
  dateRange: '7d',
  client: '',
  account: '',
  eventType: '',
};

function filtersKey(filters: ReportFilters): string {
  return JSON.stringify([
    filters.dateRange,
    filters.client,
    filters.account.trim(),
    filters.eventType,
  ]);
}

/**
 * Audit & Reports data hook. Form edits go to `draftFilters` and send nothing; `apply()` copies them
 * to `appliedFilters`. The request is currently static (no query string), so paging is off.
 */
export function useReportsQuery() {
  const [draftFilters, setDraftFilters] = useState<ReportFilters>(DEFAULT_REPORT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters>(DEFAULT_REPORT_FILTERS);

  const appliedKey = filtersKey(appliedFilters);

  const query = useQuery({
    queryKey: ['reports', appliedKey],
    queryFn: () => getReports(),
    retry: false,
  });

  const updateDraft = useCallback((patch: Partial<ReportFilters>) => {
    setDraftFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const apply = useCallback(() => {
    if (filtersKey(draftFilters) === appliedKey) {
      void query.refetch();
      return;
    }
    setAppliedFilters(draftFilters);
  }, [draftFilters, appliedKey, query]);

  return {
    draftFilters,
    updateDraft,
    appliedFilters,
    apply,
    data: query.data,
    rows: query.data?.auditLog ?? [],
    hasMore: false,
    loadMore: () => undefined,
    isLoadingMore: false,
    loadMoreError: null,
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    retry: () => void query.refetch(),
  };
}
