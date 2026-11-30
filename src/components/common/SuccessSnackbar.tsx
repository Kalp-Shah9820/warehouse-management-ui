import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';

interface SuccessSnackbarProps {
  /** null hides it. The id restarts the timer, even if the same text is shown twice. */
  message: { id: number; text: string } | null;
  onClose: () => void;
}

export function SuccessSnackbar({ message, onClose }: SuccessSnackbarProps) {
  return (
    <Snackbar
      key={message?.id}
      open={message !== null}
      autoHideDuration={6000}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      onClose={(_, reason) => {
        // The next click anywhere must not hide a message that was not read yet.
        if (reason !== 'clickaway') onClose();
      }}
    >
      <Alert severity="success" variant="filled" onClose={onClose}>
        {message?.text}
      </Alert>
    </Snackbar>
  );
}
