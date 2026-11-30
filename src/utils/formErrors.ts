import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '../api/client';

/**
 * Show each error the API reports at the input it names, and focus the first one. What does not
 * belong to any of the inputs becomes the form's "root" error, with the given message.
 */
export function showApiError<Form extends FieldValues>(
  error: unknown,
  inputs: Path<Form>[],
  setError: UseFormSetError<Form>,
  rootMessage: string,
) {
  const fields = error instanceof ApiError ? error.fields : {};
  const names = inputs.filter((name) => fields[name]);
  names.forEach((name, index) => {
    setError(name, { message: fields[name]?.join(' ') }, { shouldFocus: index === 0 });
  });
  if (names.length === 0) setError('root', { message: rootMessage });
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong.';
}
