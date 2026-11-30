import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { Fragment, type ReactNode } from 'react';
import type { Location } from '../../api/types';
import { MapCell } from './MapCell';

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];
const ROWS = [1, 2, 3, 4, 5];

/** The 5×5 grid: columns A–E from left to right, rows 1–5 from top to bottom. */
function Grid({ cell }: { cell: (code: string) => ReactNode }) {
  const header = { fontWeight: 600, color: 'text.secondary', textAlign: 'center' };
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto repeat(5, minmax(0, 1fr))',
        gap: { xs: 0.5, sm: 1 },
      }}
    >
      {/* Hidden from screen readers: every cell already says its own code. */}
      <span aria-hidden />
      {COLUMNS.map((column) => (
        <Box key={column} aria-hidden sx={header}>
          {column}
        </Box>
      ))}
      {ROWS.map((row) => (
        <Fragment key={row}>
          <Box aria-hidden sx={{ ...header, alignSelf: 'center', pr: 0.5 }}>
            {row}
          </Box>
          {COLUMNS.map((column) => (
            <Fragment key={column}>{cell(`${column}${row}`)}</Fragment>
          ))}
        </Fragment>
      ))}
    </Box>
  );
}

interface WarehouseMapProps {
  locations: Location[];
  selectedCode: string | null;
  onSelect: (code: string) => void;
}

export function WarehouseMap({ locations, selectedCode, onSelect }: WarehouseMapProps) {
  const byCode = new Map(locations.map((location) => [location.code, location]));
  return (
    <Box role="group" aria-label="Warehouse map">
      <Grid
        cell={(code) => {
          const location = byCode.get(code);
          // Keeps its place in the grid even if the API did not send it.
          if (!location) return <span />;
          return (
            <MapCell location={location} selected={code === selectedCode} onSelect={onSelect} />
          );
        }}
      />
    </Box>
  );
}

export function WarehouseMapSkeleton() {
  return (
    <Box role="status" aria-label="Loading the warehouse map">
      <Grid cell={() => <Skeleton variant="rounded" sx={{ height: { xs: 88, sm: 116 } }} />} />
    </Box>
  );
}
