import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  CreateUserRequest,
  DashboardSummary,
  LoadRequest,
  Location,
  Pallet,
  Shuttle,
  UnloadRequest,
  UpdateUserRequest,
  User,
} from './types';

/** Changes made by other users must be visible on the map within 5 seconds. */
const MAP_POLL_MS = 3000;
const PAGE_POLL_MS = 5000;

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

// --- Warehouse -----------------------------------------------------------------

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

/** The pallets in stock. There are at most 24. */
export function useStoredPallets() {
  return useQuery({
    queryKey: ['pallets', 'STORED'],
    queryFn: ({ signal }) => api<Pallet[]>('/api/pallets/?status=STORED', { signal }),
    refetchInterval: PAGE_POLL_MS,
  });
}

export function useShuttle() {
  return useQuery({
    queryKey: ['shuttle'],
    queryFn: ({ signal }) => api<Shuttle>('/api/shuttle/', { signal }),
    refetchInterval: PAGE_POLL_MS,
  });
}

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: ({ signal }) => api<DashboardSummary>('/api/dashboard/summary/', { signal }),
    refetchInterval: PAGE_POLL_MS,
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

// --- Users ---------------------------------------------------------------------

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: ({ signal }) => api<User[]>('/api/users/', { signal }),
  });
}

function useUserMutation<Request, Response>(send: (request: Request) => Promise<Response>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['users'] }),
  });
}

export const useCreateUser = () =>
  useUserMutation((body: CreateUserRequest) => api<User>('/api/users/', { method: 'POST', body }));

export const useUpdateUser = () =>
  useUserMutation(({ id, ...body }: UpdateUserRequest) =>
    api<User>(`/api/users/${id}/`, { method: 'PATCH', body }),
  );

export const useSetPassword = () =>
  useUserMutation(({ id, password }: { id: number; password: string }) =>
    api<void>(`/api/users/${id}/set-password/`, { method: 'POST', body: { password } }),
  );
