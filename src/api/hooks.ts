import { useQuery } from '@tanstack/react-query';
import { api } from './client';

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
