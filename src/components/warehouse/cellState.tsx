import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import type { SvgIconComponent } from '@mui/icons-material';
import type { Location } from '../../api/types';

export type CellState = 'free' | 'occupied' | 'transfer';

export function cellState(location: Location): CellState {
  if (location.kind === 'TRANSFER') return 'transfer';
  return location.pallet ? 'occupied' : 'free';
}

/** Text and icon for each state, so that it never depends on the colour alone. */
export const CELL_STATES: Record<CellState, { label: string; Icon: SvgIconComponent }> = {
  free: { label: 'Free', Icon: CheckCircleOutlinedIcon },
  occupied: { label: 'Occupied', Icon: Inventory2Icon },
  transfer: { label: 'Transfer point', Icon: SwapHorizIcon },
};
