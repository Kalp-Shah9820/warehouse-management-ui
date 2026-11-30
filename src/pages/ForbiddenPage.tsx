import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import { useUser } from '../auth/AuthContext';
import { ROLE_LABELS } from '../auth/roles';

export function ForbiddenPage() {
  const { role } = useUser();
  return (
    <>
      <Typography variant="h1" gutterBottom>
        Forbidden
      </Typography>
      <Typography sx={{ mb: 2 }}>
        Your role ({ROLE_LABELS[role]}) does not have access to this page.
      </Typography>
      <Button component={Link} to="/" variant="contained">
        Go to the warehouse
      </Button>
    </>
  );
}
