import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { Location, Pallet } from '../../api/types';
import { formatDateTime } from '../../utils/format';
import { CELL_STATES, cellState } from './cellState';

function PalletFields({ pallet }: { pallet: Pallet }) {
  const fields = [
    ['Pallet number', pallet.pallet_number],
    ['Barcode', pallet.barcode],
    ['Product', pallet.product_name],
    ['Quantity', String(pallet.quantity)],
    ['Loaded', formatDateTime(pallet.loaded_at)],
    ['Loaded by', pallet.loaded_by],
  ];
  return (
    <Box
      component="dl"
      sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 1, m: 0 }}
    >
      {fields.map(([label, value]) => (
        <Box key={label} sx={{ display: 'contents' }}>
          <Box component="dt" sx={{ color: 'text.secondary' }}>
            {label}
          </Box>
          {/* Long barcodes and product names have no spaces to break at. */}
          <Box component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>
            {value}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** What is known about one location. Follows the map when it refreshes. */
export function LocationDetails({ location }: { location: Location }) {
  const { label, Icon } = CELL_STATES[cellState(location)];
  return (
    <>
      <Typography variant="h2" gutterBottom>
        Location {location.code}
      </Typography>
      <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Icon aria-hidden fontSize="small" />
        {label}
      </Typography>
      {location.pallet && <PalletFields pallet={location.pallet} />}
      {!location.pallet && location.kind === 'STORAGE' && (
        <Typography>This location can store one pallet.</Typography>
      )}
      {location.kind === 'TRANSFER' && (
        <Typography>
          Pallets enter and leave the warehouse here. Nothing is stored at this location.
        </Typography>
      )}
    </>
  );
}
