import type { Role } from '../api/types';

/**
 * What each role may do. The API enforces these rules. They are repeated here only to hide
 * what would be refused anyway.
 */
const EVERYONE: Role[] = ['ADMIN', 'AUDITOR', 'TECHNICIAN'];

export const PERMISSIONS = {
  viewWarehouse: EVERYONE,
  viewShuttle: EVERYONE,
  changeStock: ['ADMIN', 'TECHNICIAN'],
  viewDashboard: ['ADMIN', 'AUDITOR'],
  manageUsers: ['ADMIN'],
} satisfies Record<string, Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | undefined, permission: Permission) {
  const allowed: Role[] = PERMISSIONS[permission];
  return role !== undefined && allowed.includes(role);
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Admin',
  AUDITOR: 'Auditor',
  TECHNICIAN: 'Technician',
};
