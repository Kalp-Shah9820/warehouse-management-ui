import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import type { Location } from '../../api/types';
import { cellColors } from '../../theme';
import { CELL_STATES, cellState } from './cellState';

interface MapCellProps {
  location: Location;
  selected: boolean;
  onSelect: (code: string) => void;
}

export function MapCell({ location, selected, onSelect }: MapCellProps) {
  const state = cellState(location);
  const { label, Icon } = CELL_STATES[state];
  const colors = cellColors[state];
  const { code, pallet } = location;

  // Read out by screen readers, for example "B2, occupied, pallet P-1002".
  const name = [code, label.toLowerCase(), pallet && `pallet ${pallet.pallet_number}`]
    .filter(Boolean)
    .join(', ');

  return (
    <ButtonBase
      data-testid={`cell-${code}`}
      data-state={state}
      aria-label={name}
      aria-pressed={selected}
      onClick={() => onSelect(code)}
      sx={{
        // Fixed, so the map does not move when a pallet with a long number arrives.
        height: { xs: 88, sm: 116 },
        p: { xs: 0.25, sm: 1 },
        flexDirection: 'column',
        justifyContent: 'center',
        borderRadius: 1,
        border: `${state === 'transfer' ? '2px dashed' : '1px solid'} ${colors.border}`,
        bgcolor: colors.background,
        color: colors.text,
        // Drawn inside the border, so selecting a cell does not move the others.
        boxShadow: selected ? `inset 0 0 0 3px ${colors.border}` : 'none',
      }}
    >
      <Box component="span" sx={{ fontWeight: 700, fontSize: { xs: '0.75rem', sm: '0.95rem' } }}>
        {code}
      </Box>
      <Icon aria-hidden sx={{ fontSize: { xs: 18, sm: 24 } }} />
      <Box
        component="span"
        sx={{ fontSize: { xs: '0.65rem', sm: '0.85rem' }, lineHeight: 1.2, textAlign: 'center' }}
      >
        {label}
      </Box>
      {pallet && (
        <Box
          component="span"
          title={pallet.pallet_number}
          sx={{
            maxWidth: '100%',
            fontSize: { xs: '0.65rem', sm: '0.8rem' },
            lineHeight: 1.2,
            textAlign: 'center',
            overflowWrap: 'anywhere',
            // Narrow cells need two lines for a number like DEMO-0001. Longer ones end in "…".
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: '2',
            overflow: 'hidden',
          }}
        >
          {pallet.pallet_number}
        </Box>
      )}
    </ButtonBase>
  );
}
