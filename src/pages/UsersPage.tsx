import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useUsers } from '../api/hooks';
import type { User } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { QueryView } from '../components/common/QueryView';
import { SuccessSnackbar } from '../components/common/SuccessSnackbar';
import {
  ActivationDialog,
  ChangeRoleDialog,
  CreateUserDialog,
  ResetPasswordDialog,
} from '../components/users/UserDialogs';
import { UsersTable, type UserAction } from '../components/users/UsersTable';

type OpenDialog = { type: 'create' } | { type: UserAction; user: User };

export function UsersPage() {
  const currentUser = useUser();
  const users = useUsers();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);

  const onClose = () => setDialog(null);
  const onDone = (text: string) => {
    onClose();
    setMessage({ id: Date.now(), text });
  };

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="h1">Users</Typography>
        <Button variant="contained" onClick={() => setDialog({ type: 'create' })}>
          Create user
        </Button>
      </Box>
      <QueryView query={users} height={320}>
        {(data) => (
          <Paper sx={{ p: 2 }}>
            <UsersTable
              users={data}
              currentUserId={currentUser.id}
              onAction={(type, user) => setDialog({ type, user })}
            />
          </Paper>
        )}
      </QueryView>

      {/* Added only while open, so each time starts with an empty form and no old error. */}
      {dialog?.type === 'create' && <CreateUserDialog onClose={onClose} onDone={onDone} />}
      {dialog?.type === 'role' && (
        <ChangeRoleDialog user={dialog.user} onClose={onClose} onDone={onDone} />
      )}
      {dialog?.type === 'password' && (
        <ResetPasswordDialog
          user={dialog.user}
          isSelf={dialog.user.id === currentUser.id}
          onClose={onClose}
          onDone={onDone}
        />
      )}
      {dialog?.type === 'activation' && (
        <ActivationDialog user={dialog.user} onClose={onClose} onDone={onDone} />
      )}
      <SuccessSnackbar message={message} onClose={() => setMessage(null)} />
    </>
  );
}
