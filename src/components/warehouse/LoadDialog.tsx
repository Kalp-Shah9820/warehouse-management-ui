import { zodResolver } from '@hookform/resolvers/zod';
import Alert from '@mui/material/Alert';
import TextField from '@mui/material/TextField';
import { useForm, useWatch } from 'react-hook-form';
import { useLoadPallet } from '../../api/hooks';
import type { LoadRequest, Location, Pallet } from '../../api/types';
import { showApiError } from '../../utils/formErrors';
import { FormDialog } from '../common/FormDialog';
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

  const submit = handleSubmit(async (data) => {
    try {
      onLoaded(await loadPallet.mutateAsync(data));
    } catch (error) {
      const inputs = Object.keys(data) as (keyof LoadRequest)[];
      showApiError(error, inputs, setError, operationErrorMessage(error, 'loaded'));
    }
  });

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
    <FormDialog
      title="Load pallet"
      description={
        'The pallet is built at the transfer point A1. The shuttle then moves it to its ' +
        'destination.'
      }
      submitLabel="Load"
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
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
    </FormDialog>
  );
}
