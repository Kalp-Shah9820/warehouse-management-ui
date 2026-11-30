import Alert from '@mui/material/Alert';
import { useEffect, useState } from 'react';
import { useHealth } from '../../api/hooks';

const SLOW_AFTER_MS = 3000;

/** Explains a slow first answer: a free hosted API sleeps and needs about a minute to start. */
export function ServerWakeBanner() {
  const { isSuccess, failureCount } = useHealth();

  if (isSuccess) return null;
  if (failureCount > 0) {
    return (
      <Alert severity="warning">Cannot reach the server yet. Trying again every few seconds…</Alert>
    );
  }
  return <SlowNotice />;
}

/** Shows its message only after it has been on the page for a while. */
function SlowNotice() {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!isSlow) return null;
  return (
    <Alert severity="info">The server is waking up. This can take about a minute.</Alert>
  );
}
