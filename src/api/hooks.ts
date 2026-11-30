import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { Location } from './types';

/** Changes made by other users must be visible within 5 seconds. */
const MAP_POLL_MS = 3000;

/** Asks once whether the API is ready, and keeps trying until it is. */
export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => api<{ status: string }>('/health/', { signal }),
    retry: true,
    retryDelay: 3000,
    staleTime: Infinity,
  });
}

/**
 * All 25 locations with their pallets. Asked again every 3 seconds while the page is visible,
 * and at once when it becomes visible again.
 */
export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: ({ signal }) => api<Location[]>('/api/locations/', { signal }),
    refetchInterval: MAP_POLL_MS,
  });
}
