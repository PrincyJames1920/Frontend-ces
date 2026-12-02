import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getClients, getEntitlements } from '../api/entitlementsApi';
import type { EntitlementSearchParams } from '../types/entitlement.types';

/**
 * TanStack Query hook for the entitlements directory with `keepPreviousData`
 * so paging and sorting transitions do not flash an empty table.
 */
export function useEntitlementsQuery(params: EntitlementSearchParams) {
  return useQuery({
    queryKey: ['entitlements', params],
    queryFn: () => getEntitlements(params),
    placeholderData: keepPreviousData,
  });
}

/**
 * TanStack Query hook for reference clients and their originating channels.
 */
export function useClientsQuery() {
  return useQuery({
    queryKey: ['ref', 'clients'],
    queryFn: getClients,
  });
}
