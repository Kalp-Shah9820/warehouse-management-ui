import Typography from '@mui/material/Typography';
import type { DashboardSummary, OccupancyDay } from '../../api/types';
import { formatDay } from '../../utils/format';
import { DataTable, type Column } from '../common/DataTable';
import { OccupancyChart } from './OccupancyChart';
import { SOURCE_LABELS } from './sources';

const COLUMNS: Column<OccupancyDay>[] = [
  { header: 'Day (UTC)', cell: (day) => <time dateTime={day.date}>{formatDay(day.date)}</time> },
  { header: 'Occupied', cell: (day) => day.occupied, numeric: true },
  { header: 'Free', cell: (day) => day.free, numeric: true },
  { header: 'Source', cell: (day) => SOURCE_LABELS[day.source] },
];

export function OccupancyHistory({ summary }: { summary: DashboardSummary }) {
  return (
    <>
      <OccupancyChart history={summary.history} capacity={summary.capacity} />
      <DataTable
        label="Occupancy history"
        columns={COLUMNS}
        rows={summary.history}
        rowKey={(day) => day.date}
        empty="There is no history yet."
      />
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 2 }}>
        Each day shows the occupancy after its last load or unload, in UTC. Today is counted live.
        &ldquo;No change&rdquo; means that nothing was loaded or unloaded that day, so it repeats the
        day before. &ldquo;Sample&rdquo; days were created for demonstration.
      </Typography>
    </>
  );
}
