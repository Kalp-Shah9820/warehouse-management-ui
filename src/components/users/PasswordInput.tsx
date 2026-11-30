import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

interface PasswordInputProps {
  field: UseFormRegisterReturn;
  label: string;
  error?: string;
  autoFocus?: boolean;
}

/** For a new password. The admin has to pass it on, so it can be made visible. */
export function PasswordInput({ field, label, error, autoFocus }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const { ref, ...rest } = field;
  return (
    <TextField
      {...rest}
      inputRef={ref}
      label={label}
      type={visible ? 'text' : 'password'}
      // Tells browsers not to fill in the admin's own password.
      autoComplete="new-password"
      required
      autoFocus={autoFocus}
      error={!!error}
      helperText={error ?? 'At least 12 characters. Not a common word and not only digits.'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={visible ? 'Hide characters' : 'Show characters'}
                edge="end"
                onClick={() => setVisible(!visible)}
              >
                {visible ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
