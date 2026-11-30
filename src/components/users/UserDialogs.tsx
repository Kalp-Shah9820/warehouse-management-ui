import { zodResolver } from '@hookform/resolvers/zod';
import TextField from '@mui/material/TextField';
import { useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { useCreateUser, useSetPassword, useUpdateUser } from '../../api/hooks';
import type { User } from '../../api/types';
import { ROLE_LABELS } from '../../auth/roles';
import { errorMessage, showApiError } from '../../utils/formErrors';
import { FormDialog } from '../common/FormDialog';
import { PasswordInput } from './PasswordInput';
import { RoleSelect } from './RoleSelect';
import { createUserSchema, passwordSchema, roleSchema } from './userSchema';

interface DialogProps {
  onClose: () => void;
  /** Called with the text of the success message. */
  onDone: (message: string) => void;
}

interface UserDialogProps extends DialogProps {
  user: User;
}

export function CreateUserDialog({ onClose, onDone }: DialogProps) {
  const createUser = useCreateUser();
  const { register, handleSubmit, setError, formState } = useForm<
    z.input<typeof createUserSchema>,
    unknown,
    z.output<typeof createUserSchema>
  >({
    resolver: zodResolver(createUserSchema),
    defaultValues: { username: '', password: '' },
  });
  const { errors, isSubmitting } = formState;
  const { ref, ...username } = register('username');

  const onSubmit = handleSubmit(async (data) => {
    try {
      const user = await createUser.mutateAsync(data);
      onDone(`User ${user.username} created.`);
    } catch (error) {
      showApiError(error, ['username', 'password', 'role'], setError, errorMessage(error));
    }
  });

  return (
    <FormDialog
      title="Create user"
      description="Give the username and password to the new user. They can log in at once."
      submitLabel="Create"
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={(event) => void onSubmit(event)}
      onClose={onClose}
    >
      <TextField
        {...username}
        inputRef={ref}
        label="Username"
        autoComplete="off"
        autoFocus
        required
        error={!!errors.username}
        helperText={errors.username?.message}
        slotProps={{ htmlInput: { autoCapitalize: 'none', spellCheck: false } }}
      />
      <PasswordInput
        field={register('password')}
        label="Password"
        error={errors.password?.message}
      />
      <RoleSelect field={register('role')} error={errors.role?.message} />
    </FormDialog>
  );
}

export function ChangeRoleDialog({ user, onClose, onDone }: UserDialogProps) {
  const updateUser = useUpdateUser();
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof roleSchema>>({
    resolver: zodResolver(roleSchema),
    defaultValues: user.role === 'ADMIN' ? {} : { role: user.role },
  });
  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async ({ role }) => {
    try {
      await updateUser.mutateAsync({ id: user.id, role });
      onDone(`${user.username} is now ${ROLE_LABELS[role]}.`);
    } catch (error) {
      showApiError(error, ['role'], setError, errorMessage(error));
    }
  });

  return (
    <FormDialog
      title="Change role"
      description={
        <>
          <strong>{user.username}</strong> is {ROLE_LABELS[user.role]}. The new role applies at once.
          {user.role === 'ADMIN' && ' The admin role cannot be given back here.'}
        </>
      }
      submitLabel="Change role"
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={(event) => void onSubmit(event)}
      onClose={onClose}
    >
      <RoleSelect field={register('role')} error={errors.role?.message} />
    </FormDialog>
  );
}

export function ResetPasswordDialog({
  user,
  isSelf,
  onClose,
  onDone,
}: UserDialogProps & { isSelf: boolean }) {
  const setPassword = useSetPassword();
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '' },
  });
  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async ({ password }) => {
    try {
      await setPassword.mutateAsync({ id: user.id, password });
      onDone(`Password of ${user.username} changed.`);
    } catch (error) {
      showApiError(error, ['password'], setError, errorMessage(error));
    }
  });

  return (
    <FormDialog
      title="Reset password"
      description={
        <>
          Set a new password for <strong>{user.username}</strong>.{' '}
          {isSelf
            ? 'This is your own account: you will be logged out and have to log in again.'
            : 'They will be logged out and have to log in with it.'}
        </>
      }
      submitLabel="Set password"
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={(event) => void onSubmit(event)}
      onClose={onClose}
    >
      <PasswordInput
        field={register('password')}
        label="New password"
        error={errors.password?.message}
        autoFocus
      />
    </FormDialog>
  );
}

/** Deactivates an active user, or reactivates an inactive one. */
export function ActivationDialog({ user, onClose, onDone }: UserDialogProps) {
  const updateUser = useUpdateUser();
  // Our own state instead of the mutation's, which would allow a double click (see UnloadDialog).
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const action = user.is_active ? 'Deactivate' : 'Reactivate';

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(undefined);
    try {
      await updateUser.mutateAsync({ id: user.id, is_active: !user.is_active });
      onDone(`User ${user.username} ${action.toLowerCase()}d.`);
    } catch (failure) {
      setError(errorMessage(failure));
      setIsSubmitting(false);
    }
  };

  return (
    <FormDialog
      title={`${action} user?`}
      description={
        user.is_active ? (
          <>
            <strong>{user.username}</strong> will be logged out and cannot log in any more. Their
            history is kept, and you can reactivate them later.
          </>
        ) : (
          <>
            <strong>{user.username}</strong> will be able to log in again with their password and
            the role {ROLE_LABELS[user.role]}.
          </>
        )
      }
      submitLabel={action}
      isSubmitting={isSubmitting}
      error={error}
      onSubmit={(event) => void onSubmit(event as FormEvent)}
      onClose={onClose}
    />
  );
}
