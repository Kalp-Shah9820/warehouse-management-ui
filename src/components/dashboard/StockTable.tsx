import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { Pallet } from '../../api/types';
import { formatDateTime } from '../../utils/format';
import { DataTable, type Column } from '../common/DataTable';

const COLUMNS: Column<Pallet>[] = [
  { header: 'Location', cell: (pallet) => pallet.location },
  { header: 'Pallet number', cell: (pallet) => pallet.pallet_number, wrap: true },
  { header: 'Product', cell: (pallet) => pallet.product_name, wrap: true },
  { header: 'Barcode', cell: (pallet) => pallet.barcode, wrap: true },
  { header: 'Quantity', cell: (pallet) => pallet.quantity, numeric: true },
  { header: 'Loaded', cell: (pallet) => formatDateTime(pallet.loaded_at) },
  { header: 'Loaded by', cell: (pallet) => pallet.loaded_by },
];

/** At most 24 pallets are in stock, so they are all loaded and searched here. */
export function StockTable({ pallets }: { pallets: Pallet[] }) {
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const found = pallets
    .filter((pallet) =>
      [pallet.location ?? '', pallet.pallet_number, pallet.product_name, pallet.barcode].some(
        (value) => value.toLowerCase().includes(text),
      ),
    )
    .sort((a, b) => (a.location ?? '').localeCompare(b.location ?? ''));

  return (
    <>
      <TextField
        label="Search stock"
        type="search"
        size="small"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        helperText="Location, pallet number, product or barcode"
        sx={{ width: '100%', maxWidth: 360, mb: 1 }}
      />
      <Typography variant="body2" role="status" sx={{ color: 'text.secondary', mb: 1 }}>
        {found.length} of {pallets.length} pallets
      </Typography>
      <DataTable
        label="Stock"
        columns={COLUMNS}
        rows={found}
        rowKey={(pallet) => pallet.id}
        empty={pallets.length === 0 ? 'The warehouse is empty.' : 'No pallet matches the search.'}
      />
    </>
  );
}
