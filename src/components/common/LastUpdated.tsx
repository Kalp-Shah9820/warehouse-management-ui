import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { formatTime } from '../../utils/format';

interface LastUpdatedProps {
  /** Time of the last successful answer, in milliseconds (0 = never). */
  at: number;
  /** The newest attempt to refresh failed, so the data on the page may be old. */
  isStale: boolean;
}

export function LastUpdated({ at, isStale }: LastUpdatedProps) {
  if (!at) return null;
  const date = new Date(at);
  const time = <time dateTime={date.toISOString()}>{formatTime(date)}</time>;

  if (isStale) {
    return (
      <Alert severity="warning">
        Cannot refresh. Showing the data from {time}. Trying again every few seconds…
      </Alert>
    );
  }
  return (
    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
      Last updated {time}
    </Typography>
  );
}
