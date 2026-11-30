import Box from '@mui/material/Box';
import type { Location } from '../../api/types';
import { cellColors } from '../../theme';
import { CELL_STATES, cellState, type CellState } from './cellState';

const ORDER: CellState[] = ['free', 'occupied', 'transfer'];

/** Explains the colours and icons, with the number of cells in each state. */
export function MapLegend({ locations }: { locations: Location[] }) {
  const count = (state: CellState) => locations.filter((l) => cellState(l) === state).length;
  return (
    <Box
      component="ul"
      aria-label="Legend"
      sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3, rowGap: 1, m: 0, p: 0, listStyle: 'none' }}
    >
      {ORDER.map((state) => {
        const { label, Icon } = CELL_STATES[state];
        const colors = cellColors[state];
        return (
          <Box component="li" key={state} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              aria-hidden
              sx={{
                display: 'flex',
                p: 0.5,
                borderRadius: 1,
                border: `${state === 'transfer' ? '2px dashed' : '1px solid'} ${colors.border}`,
                bgcolor: colors.background,
                color: colors.text,
              }}
            >
              <Icon fontSize="small" />
            </Box>
            {label} ({count(state)})
          </Box>
        );
      })}
    </Box>
  );
}
