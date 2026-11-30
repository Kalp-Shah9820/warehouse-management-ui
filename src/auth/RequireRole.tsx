import { Outlet } from 'react-router';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { useUser } from './AuthContext';
import { can, type Permission } from './roles';

/** Shows the pages inside it only to roles with the permission. The API checks it as well. */
export function RequireRole({ permission }: { permission: Permission }) {
  const user = useUser();
  return can(user.role, permission) ? <Outlet /> : <ForbiddenPage />;
}
