import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { OccupancyDay } from '../../api/types';
import { chartColors } from '../../theme';
import { formatDay } from '../../utils/format';
import { SOURCE_LABELS } from './sources';

const TEXT = 'rgba(0, 0, 0, 0.6)';
const GRID = '#E3E6EA';
const tick = { fill: TEXT, fontSize: 12 };
// A 2px line in the background colour leaves a gap between the two parts of a bar.
const gap = { stroke: '#FFFFFF', strokeWidth: 2 };

function DayTooltip({ day }: { day: OccupancyDay | undefined }) {
  if (!day) return null;
  return (
    <Paper elevation={3} sx={{ p: 1, fontSize: '0.85rem' }}>
      <strong>{formatDay(day.date)}</strong>
      <div>Occupied: {day.occupied}</div>
      <div>Free: {day.free}</div>
      <Box sx={{ color: 'text.secondary' }}>{SOURCE_LABELS[day.source]}</Box>
    </Paper>
  );
}

/** Occupied and free locations of the last 7 days. The table below it has the same numbers. */
export function OccupancyChart({ history, capacity }: { history: OccupancyDay[]; capacity: number }) {
  return (
    <Box role="group" aria-label="Chart of occupied and free locations over the past 7 days">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={history} margin={{ top: 0, right: 8, bottom: 20, left: 8 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDay}
            tick={tick}
            stroke={GRID}
            tickLine={false}
            label={{ value: 'Day (UTC)', position: 'insideBottom', offset: -14, ...tick }}
          />
          <YAxis
            domain={[0, capacity]}
            ticks={[0, 6, 12, 18, 24]}
            tick={tick}
            stroke={GRID}
            tickLine={false}
            width={48}
            label={{ value: 'Locations', angle: -90, position: 'insideLeft', ...tick }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(0, 0, 0, 0.04)' }}
            isAnimationActive={false}
            content={({ active, payload }) =>
              active ? <DayTooltip day={payload[0]?.payload as OccupancyDay | undefined} /> : null
            }
          />
          <Legend
            verticalAlign="top"
            height={36}
            // In the order of the bars. The default sorts the names alphabetically.
            itemSorter={null}
            // The names stay in the text colour. Only the square carries the bar's colour.
            formatter={(name: string) => <span style={{ color: 'rgba(0, 0, 0, 0.87)' }}>{name}</span>}
          />
          <Bar
            dataKey="occupied"
            name="Occupied"
            stackId="day"
            fill={chartColors.occupied}
            maxBarSize={24}
            isAnimationActive={false}
            {...gap}
          />
          <Bar
            dataKey="free"
            name="Free"
            stackId="day"
            fill={chartColors.free}
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
            {...gap}
          />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}
