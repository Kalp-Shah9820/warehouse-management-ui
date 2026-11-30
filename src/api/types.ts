/** The shapes the API sends and receives. Dates are ISO text in UTC. */

export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export interface User {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: Role;
}

export interface UpdateUserRequest {
  id: number;
  role?: Role;
  is_active?: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  status: 'STORED' | 'UNLOADED';
  /** Location code, or null once the pallet is unloaded. */
  location: string | null;
  loaded_at: string;
  loaded_by: string;
  unloaded_at: string | null;
  unloaded_by: string | null;
}

export interface Location {
  code: string;
  column: string;
  row: number;
  kind: 'TRANSFER' | 'STORAGE';
  pallet: Pallet | null;
}

export interface LoadRequest {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location_code: string;
}

export interface UnloadRequest {
  location_code: string;
  /** The pallet the user confirmed. The API refuses if another one is there by now. */
  pallet_number?: string;
}

export interface Movement {
  id: number;
  type: 'LOAD' | 'UNLOAD';
  pallet_number: string;
  product_name: string;
  quantity: number;
  from_location: string;
  to_location: string;
  performed_by: string;
  created_at: string;
}

export interface Shuttle {
  identifier: string;
  status: 'IDLE' | 'BUSY' | 'CHARGING' | 'MAINTENANCE' | 'OFFLINE';
  battery_percent: number;
  last_operation_at: string | null;
  updated_at: string;
}

export interface OccupancyDay {
  /** YYYY-MM-DD */
  date: string;
  occupied: number;
  free: number;
  /** CARRIED: nothing was recorded that day, so it repeats the day before. */
  source: 'RECORDED' | 'SAMPLE' | 'CARRIED';
}

export interface DashboardSummary {
  capacity: number;
  occupied: number;
  free: number;
  utilisation_pct: number;
  history: OccupancyDay[];
  recent_movements: Movement[];
}

/** The body of every error response. */
export interface ErrorBody {
  error: {
    code: string;
    message: string;
    /** Messages per input name. Empty if the error is not about an input. */
    fields: Record<string, string[]>;
  };
}
