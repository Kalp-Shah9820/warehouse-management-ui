import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import type { User } from '../../api/types';
import { ROLE_LABELS } from '../../auth/roles';
import { formatDateTime } from '../../utils/format';
import { DataTable, type Column } from '../common/DataTable';

export type UserAction = 'role' | 'password' | 'activation';

interface UsersTableProps {
  users: User[];
  currentUserId: number;
  onAction: (action: UserAction, user: User) => void;
}

export function UsersTable({ users, currentUserId, onAction }: UsersTableProps) {
  const columns: Column<User>[] = [
    {
      header: 'Username',
      cell: (user) => (user.id === currentUserId ? `${user.username} (you)` : user.username),
      wrap: true,
    },
    { header: 'Role', cell: (user) => ROLE_LABELS[user.role] },
    {
      header: 'Status',
      cell: (user) => (
        <Chip
          size="small"
          variant="outlined"
          label={user.is_active ? 'Active' : 'Inactive'}
          color={user.is_active ? 'success' : 'default'}
        />
      ),
    },
    {
      header: 'Last login',
      cell: (user) => (user.last_login ? formatDateTime(user.last_login) : 'Never'),
    },
    {
      header: 'Actions',
      cell: (user) => {
        const activation = user.is_active ? 'Deactivate' : 'Reactivate';
        // The name tells apart the same buttons of different rows for screen readers.
        const button = (action: UserAction, label: string) => (
          <Button
            size="small"
            aria-label={`${label} ${user.username}`}
            onClick={() => onAction(action, user)}
          >
            {label}
          </Button>
        );
        return (
          <Box sx={{ display: 'flex', gap: 1 }}>
            {/* The API does not let admins lock themselves out. */}
            {user.id !== currentUserId && button('role', 'Change role')}
            {button('password', 'Reset password')}
            {user.id !== currentUserId && button('activation', activation)}
          </Box>
        );
      },
    },
  ];

  return (
    <DataTable
      label="Users"
      columns={columns}
      rows={users}
      rowKey={(user) => user.id}
      empty="There are no users."
    />
  );
}
