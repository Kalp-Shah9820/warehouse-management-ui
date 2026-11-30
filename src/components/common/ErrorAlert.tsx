import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

interface ErrorAlertProps {
  message: string;
  onRetry: () => void;
}

/** For data that could not be loaded at all. */
export function ErrorAlert({ message, onRetry }: ErrorAlertProps) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {message}
    </Alert>
  );
}
