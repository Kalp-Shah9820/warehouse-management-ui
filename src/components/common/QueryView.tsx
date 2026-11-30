import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { errorMessage } from '../../utils/formErrors';
import { ErrorAlert } from './ErrorAlert';

interface QueryViewProps<Data> {
  query: UseQueryResult<Data>;
  /** Height of the grey box shown while loading, in pixels. */
  height: number;
  children: (data: Data) => ReactNode;
}

/** The three states of loaded data: loading, failed (with retry), and the content. */
export function QueryView<Data>({ query, height, children }: QueryViewProps<Data>) {
  // Once there is data it stays, even if refreshing it fails.
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return (
      <ErrorAlert message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
    );
  }
  return (
    <Box role="status" aria-label="Loading">
      <Skeleton variant="rounded" height={height} />
    </Box>
  );
}
