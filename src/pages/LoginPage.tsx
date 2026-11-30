import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ServerWakeBanner } from '../components/common/ServerWakeBanner';

const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginForm = z.infer<typeof schema>;

export function LoginPage() {
  const { status, endReason, login } = useAuth();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    resetField,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });

  // Also the way out of this page: logging in makes this true.
  if (status !== 'signedOut') {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? '/'} replace />;
  }

  const onSubmit = async ({ username, password }: LoginForm) => {
    try {
      await login(username, password);
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Something went wrong.';
      resetField('password');
      setError('root', { message });
      setFocus('password');
    }
  };

  // MUI needs the input's ref under another name. react-hook-form uses it to set the focus.
  const { ref: usernameRef, ...username } = register('username');
  const { ref: passwordRef, ...password } = register('password');

  return (
    <>
      <ServerWakeBanner />
      <Box component="main" sx={{ display: 'flex', justifyContent: 'center', p: 2, pt: { sm: 10 } }}>
        <Paper sx={{ p: 4, width: '100%', maxWidth: 400 }}>
          <Typography variant="h1" gutterBottom>
            Warehouse Management
          </Typography>
          <Typography sx={{ mb: 2 }}>Log in to continue.</Typography>

          {/* noValidate: our own messages replace the browser's. */}
          <Box
            component="form"
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            {errors.root ? (
              <Alert severity="error">{errors.root.message}</Alert>
            ) : (
              endReason === 'expired' && (
                <Alert severity="warning">Session ended. Please log in again.</Alert>
              )
            )}
            <TextField
              {...username}
              inputRef={usernameRef}
              label="Username"
              autoComplete="username"
              autoFocus
              error={!!errors.username}
              helperText={errors.username?.message}
              slotProps={{ htmlInput: { autoCapitalize: 'none', spellCheck: false } }}
            />
            <TextField
              {...password}
              inputRef={passwordRef}
              label="Password"
              type="password"
              autoComplete="current-password"
              error={!!errors.password}
              helperText={errors.password?.message}
            />
            <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
              {isSubmitting ? 'Logging in…' : 'Log in'}
            </Button>
          </Box>
        </Paper>
      </Box>
    </>
  );
}
