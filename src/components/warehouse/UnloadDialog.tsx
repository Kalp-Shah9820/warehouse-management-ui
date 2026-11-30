import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { useId, useState } from 'react';
import { ApiError } from '../../api/client';
import { useUnloadPallet } from '../../api/hooks';
import type { Pallet } from '../../api/types';
import { operationErrorMessage } from './operationError';

interface UnloadDialogProps {
  /** The pallet as it was when the dialog opened. It does not follow the map. */
  pallet: Pallet;
  locationCode: string;
  onClose: () => void;
  onUnloaded: (pallet: Pallet) => void;
}

export function UnloadDialog({ pallet, locationCode, onClose, onUnloaded }: UnloadDialogProps) {
  const id = useId();
  const unloadPallet = useUnloadPallet();
  // Our own state instead of the mutation's: React applies it before the next click, while the
  // mutation reports "pending" a moment later, so a double click would unload twice.
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // Another user was faster: the pallet is gone or replaced. Trying again cannot help.
  const isGone = error instanceof ApiError && error.status === 409;

  const onConfirm = async () => {
    setIsPending(true);
    setError(null);
    try {
      // With the number the user sees, the API refuses if another pallet is there by now.
      const request = { location_code: locationCode, pallet_number: pallet.pallet_number };
      onUnloaded(await unloadPallet.mutateAsync(request));
    } catch (failure) {
      setError(failure);
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open
      fullWidth
      maxWidth="xs"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={() => {
        if (!isPending) onClose();
      }}
    >
      <DialogTitle id={`${id}-title`}>Unload pallet?</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <DialogContentText id={`${id}-text`} sx={{ overflowWrap: 'anywhere' }}>
          Unload pallet <strong>{pallet.pallet_number}</strong> ({pallet.product_name}, quantity{' '}
          {pallet.quantity}) from location <strong>{locationCode}</strong>? The shuttle returns it
          to the transfer point A1, and it leaves the stock.
        </DialogContentText>
        {error !== null && (
          <Alert severity="error">{operationErrorMessage(error, 'unloaded')}</Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isPending} autoFocus>
          {isGone ? 'Close' : 'Cancel'}
        </Button>
        {!isGone && (
          <Button variant="contained" onClick={() => void onConfirm()} disabled={isPending}>
            {isPending ? 'Unloading…' : 'Unload'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
