import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useId, type FormEventHandler, type ReactNode } from 'react';

interface FormDialogProps {
  title: string;
  description: ReactNode;
  submitLabel: string;
  isSubmitting: boolean;
  /** An error that does not belong to one of the inputs. */
  error?: string;
  onSubmit: FormEventHandler;
  onClose: () => void;
  children?: ReactNode;
}

/** The frame of every dialog that sends something: text, inputs, error, Cancel and submit. */
export function FormDialog(props: FormDialogProps) {
  const { title, description, submitLabel, isSubmitting, error, onSubmit, onClose } = props;
  const id = useId();
  return (
    <Dialog
      open
      fullWidth
      maxWidth="xs"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={(_, reason) => {
        // A stray click beside the dialog must not throw away what was typed.
        if (reason !== 'backdropClick' && !isSubmitting) onClose();
      }}
    >
      <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
      {/* A column that can shrink, so on small screens only the inputs scroll and the buttons
          stay visible. MUI does this for us only without a form in between. */}
      <Box
        component="form"
        noValidate
        onSubmit={onSubmit}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0 }}>
          <DialogContentText id={`${id}-text`} component="div" sx={{ overflowWrap: 'anywhere' }}>
            {description}
          </DialogContentText>
          {error && <Alert severity="error">{error}</Alert>}
          {props.children}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : submitLabel}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
