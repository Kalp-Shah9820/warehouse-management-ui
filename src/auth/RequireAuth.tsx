import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ServerWakeBanner } from '../components/common/ServerWakeBanner';
import { useAuth } from './AuthContext';

/** Shows the pages inside it only to signed-in users. */
export function RequireAuth() {
  const { status, endReason, retry } = useAuth();
  const location = useLocation();

  switch (status) {
    case 'signedIn':
      return <Outlet />;

    case 'signedOut': {
      // Come back here after logging in, except after a deliberate logout: the next person
      // should start on the map and not on someone else's page.
      const from = endReason === 'loggedOut' ? undefined : location.pathname + location.search;
      return <Navigate to="/login" replace state={{ from }} />;
    }

    case 'checking':
      return (
        <>
          <ServerWakeBanner />
          <Container sx={{ py: 3 }}>
            <Typography role="status">Loading…</Typography>
          </Container>
        </>
      );

    case 'unreachable':
      return (
        <Container sx={{ py: 3 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={retry}>
                Try again
              </Button>
            }
          >
            Cannot load your account from the server.
          </Alert>
        </Container>
      );
  }
}
