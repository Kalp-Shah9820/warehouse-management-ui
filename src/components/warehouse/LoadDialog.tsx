import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { useId } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { ApiError } from '../../api/client';
import { useLoadPallet } from '../../api/hooks';
import type { LoadRequest, Location, Pallet } from '../../api/types';
import { cellState } from './cellState';
import { loadSchema, type LoadForm } from './loadSchema';
import { operationErrorMessage } from './operationError';

interface LoadDialogProps {
  locations: Location[];
  /** Chosen when the dialog opens. Empty to let the user choose. */
  initialCode: string;
  onClose: () => void;
  onLoaded: (pallet: Pallet) => void;
}

export function LoadDialog({ locations, initialCode, onClose, onLoaded }: LoadDialogProps) {
  const id = useId();
  const loadPallet = useLoadPallet();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoadForm, unknown, LoadRequest>({
    resolver: zodResolver(loadSchema),
    defaultValues: {
      pallet_number: '',
      barcode: '',
      product_name: '',
      quantity: '',
      location_code: initialCode,
    },
  });

  const chosenCode = useWatch({ control, name: 'location_code' });
  const freeCodes = locations
    .filter((location) => cellState(location) === 'free')
    .map((location) => location.code);
  // Keep the chosen location in the list if another user takes it. Otherwise the browser would
  // silently select something else. The API refuses it and says why.
  const options = [...new Set([...freeCodes, chosenCode])].filter(Boolean).sort();

  const onSubmit = async (data: LoadRequest) => {
    try {
      onLoaded(await loadPallet.mutateAsync(data));
    } catch (error) {
      const fields = error instanceof ApiError ? error.fields : {};
      const names = (Object.keys(data) as (keyof LoadRequest)[]).filter((name) => fields[name]);
      names.forEach((name, index) => {
        setError(name, { message: fields[name]?.[0] }, { shouldFocus: index === 0 });
      });
      // Anything that does not belong to one of our inputs is shown above the form.
      if (names.length === 0) setError('root', { message: operationErrorMessage(error, 'loaded') });
    }
  };

  /** Everything a text input needs: its value, its error and its ref under MUI's name. */
  const input = (name: keyof LoadForm) => {
    const { ref, ...field } = register(name);
    return {
      ...field,
      inputRef: ref,
      error: !!errors[name],
      helperText: errors[name]?.message,
      autoComplete: 'off',
      required: true,
    };
  };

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
      <DialogTitle id={`${id}-title`}>Load pallet</DialogTitle>
      {/* A column that can shrink, so on small screens only the inputs scroll and the buttons
          stay visible. MUI does this for us only without a form in between. */}
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0 }}>
          <DialogContentText id={`${id}-text`}>
            The pallet is built at the transfer point A1. The shuttle then moves it to its
            destination.
          </DialogContentText>
          {errors.root && <Alert severity="error">{errors.root.message}</Alert>}
          {freeCodes.length === 0 && (
            <Alert severity="info">The warehouse is full. Unload a pallet first.</Alert>
          )}
          <TextField {...input('pallet_number')} label="Pallet number" autoFocus />
          <TextField {...input('barcode')} label="Barcode" />
          <TextField {...input('product_name')} label="Product name" />
          <TextField
            {...input('quantity')}
            label="Quantity"
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
          <TextField
            {...input('location_code')}
            label="Destination"
            select
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            <option value="">Choose a free location</option>
            {options.map((code) => (
              <option key={code} value={code}>
                {freeCodes.includes(code) ? code : `${code} (no longer free)`}
              </option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Loading pallet…' : 'Load'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
