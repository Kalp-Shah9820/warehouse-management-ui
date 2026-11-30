import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { LoadRequest, Location, Pallet, UnloadRequest } from './types';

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

/** Everything a load or unload changes. Pages that show it ask the API again. */
const STOCK_QUERIES = ['locations', 'pallets', 'dashboard', 'shuttle'];

function useStockMutation<Request>(path: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Request) => api<Pallet>(path, { method: 'POST', body }),
    // After a failure too: it often means that someone else changed the stock.
    onSettled: () => {
      for (const key of STOCK_QUERIES) void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

export const useLoadPallet = () => useStockMutation<LoadRequest>('/api/operations/load/');
export const useUnloadPallet = () => useStockMutation<UnloadRequest>('/api/operations/unload/');
