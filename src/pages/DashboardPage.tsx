import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useDashboard, useStoredPallets } from '../api/hooks';
import { LastUpdated } from '../components/common/LastUpdated';
import { QueryView } from '../components/common/QueryView';
import { MovementsTable } from '../components/dashboard/MovementsTable';
import { OccupancyHistory } from '../components/dashboard/OccupancyHistory';
import { StatCards } from '../components/dashboard/StatCards';
import { StockTable } from '../components/dashboard/StockTable';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    // minWidth: otherwise a wide table inside would stretch the whole page.
    <Paper component="section" aria-label={title} sx={{ p: { xs: 1, sm: 2 }, minWidth: 0 }}>
      <Typography variant="h2" gutterBottom>
        {title}
      </Typography>
      {children}
    </Paper>
  );
}

export function DashboardPage() {
  const dashboard = useDashboard();
  const pallets = useStoredPallets();
  return (
    <>
      <Typography variant="h1" gutterBottom>
        Dashboard
      </Typography>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <QueryView query={dashboard} height={600}>
          {(summary) => (
            <>
              <StatCards summary={summary} />
              <Section title="Occupancy, past 7 days">
                <OccupancyHistory summary={summary} />
              </Section>
            </>
          )}
        </QueryView>
        <Section title="Stock">
          <QueryView query={pallets} height={240}>
            {(data) => <StockTable pallets={data} />}
          </QueryView>
        </Section>
        {dashboard.data && (
          <Section title="Recent movements">
            <MovementsTable movements={dashboard.data.recent_movements} />
          </Section>
        )}
        <LastUpdated
          at={dashboard.dataUpdatedAt}
          isStale={
            dashboard.isRefetchError ||
            dashboard.isPaused ||
            pallets.isRefetchError ||
            pallets.isPaused
          }
        />
      </Box>
    </>
  );
}
