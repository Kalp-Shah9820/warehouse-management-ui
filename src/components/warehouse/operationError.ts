import { ApiError } from '../../api/client';

/** A message for a failed load or unload that is not about one of the inputs. */
export function operationErrorMessage(error: unknown, done: 'loaded' | 'unloaded') {
  if (!(error instanceof ApiError)) return 'Something went wrong.';
  // Without an answer, or with a broken one, nobody knows whether the API did it.
  if (error.status === 0 || error.status >= 500) {
    return `${error.message} The pallet may or may not have been ${done}. Check the map before trying again.`;
  }
  return error.message;
}
