import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import type { DashboardSummary } from '../../api/types';

export function StatCards({ summary }: { summary: DashboardSummary }) {
  const stats = [
    { id: 'occupied', label: 'Occupied', value: String(summary.occupied) },
    { id: 'free', label: 'Free', value: String(summary.free) },
    { id: 'capacity', label: 'Capacity', value: String(summary.capacity) },
    { id: 'utilisation', label: 'Utilisation', value: `${summary.utilisation_pct}%` },
  ];
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
      }}
    >
      {stats.map(({ id, label, value }) => (
        <Paper key={id} sx={{ p: 2 }}>
          <Box component="dt" sx={{ color: 'text.secondary' }}>
            {label}
          </Box>
          <Box
            component="dd"
            data-testid={`stat-${id}`}
            sx={{ m: 0, fontSize: '2rem', fontWeight: 600, lineHeight: 1.2 }}
          >
            {value}
          </Box>
        </Paper>
      ))}
    </Box>
  );
}
