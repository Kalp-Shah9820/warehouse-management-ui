import type { Movement } from '../../api/types';
import { formatDateTime } from '../../utils/format';
import { DataTable, type Column } from '../common/DataTable';

const COLUMNS: Column<Movement>[] = [
  { header: 'Time', cell: (movement) => formatDateTime(movement.created_at) },
  { header: 'Type', cell: (movement) => (movement.type === 'LOAD' ? 'Load' : 'Unload') },
  { header: 'Pallet number', cell: (movement) => movement.pallet_number, wrap: true },
  { header: 'Product', cell: (movement) => movement.product_name, wrap: true },
  { header: 'Quantity', cell: (movement) => movement.quantity, numeric: true },
  { header: 'From', cell: (movement) => movement.from_location },
  { header: 'To', cell: (movement) => movement.to_location },
  { header: 'By', cell: (movement) => movement.performed_by },
];

export function MovementsTable({ movements }: { movements: Movement[] }) {
  return (
    <DataTable
      label="Recent movements"
      columns={COLUMNS}
      rows={movements}
      rowKey={(movement) => movement.id}
      empty="Nothing has been loaded or unloaded yet."
    />
  );
}
