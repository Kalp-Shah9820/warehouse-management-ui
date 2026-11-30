import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useShuttle } from '../api/hooks';
import type { Shuttle } from '../api/types';
import { LastUpdated } from '../components/common/LastUpdated';
import { QueryView } from '../components/common/QueryView';
import { formatDateTime } from '../utils/format';

const STATUS_LABELS: Record<Shuttle['status'], string> = {
  IDLE: 'Idle',
  BUSY: 'Busy',
  CHARGING: 'Charging',
  MAINTENANCE: 'Maintenance',
  OFFLINE: 'Offline',
};

const LOW_BATTERY = 20;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Box component="dt" sx={{ color: 'text.secondary' }}>
        {label}
      </Box>
      <Box component="dd" sx={{ m: 0 }}>
        {children}
      </Box>
    </div>
  );
}

function ShuttleCard({ shuttle }: { shuttle: Shuttle }) {
  const { identifier, status, battery_percent: battery, last_operation_at: last } = shuttle;
  const isLow = battery < LOW_BATTERY;
  return (
    <Paper component="dl" sx={{ p: 3, m: 0, maxWidth: 480, display: 'grid', gap: 2 }}>
      <Field label="Identifier">
        <Typography variant="h2" component="span" data-testid="shuttle-identifier">
          {identifier}
        </Typography>
      </Field>
      <Field label="Status">
        <span data-testid="shuttle-status">{STATUS_LABELS[status]}</span>
      </Field>
      <Field label="Battery">
        <span data-testid="shuttle-battery">{battery}%</span>
        {isLow && ' (low)'}
        <LinearProgress
          variant="determinate"
          value={battery}
          color={isLow ? 'error' : 'primary'}
          aria-label="Battery level"
          sx={{ height: 8, borderRadius: 4, mt: 0.5, '& *': { transition: 'none' } }}
        />
      </Field>
      <Field label="Last operation">{last ? formatDateTime(last) : 'None yet'}</Field>
    </Paper>
  );
}

export function ShuttlePage() {
  const shuttle = useShuttle();
  return (
    <>
      <Typography variant="h1" gutterBottom>
        Shuttle
      </Typography>
      <QueryView query={shuttle} height={240}>
        {(data) => (
          <>
            <ShuttleCard shuttle={data} />
            <Box sx={{ mt: 2 }}>
              <LastUpdated
                at={shuttle.dataUpdatedAt}
                isStale={shuttle.isRefetchError || shuttle.isPaused}
              />
            </Box>
          </>
        )}
      </QueryView>
    </>
  );
}
