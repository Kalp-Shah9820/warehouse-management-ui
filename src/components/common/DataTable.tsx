import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

export interface Column<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  /** Numbers are aligned right, with digits of equal width. */
  numeric?: boolean;
  /** For texts that can be long and have no spaces. */
  wrap?: boolean;
}

interface DataTableProps<Row> {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string | number;
  /** Shown instead of the table when there are no rows. */
  empty: string;
}

export function DataTable<Row>({ label, columns, rows, rowKey, empty }: DataTableProps<Row>) {
  if (rows.length === 0) return <Typography>{empty}</Typography>;

  const style = (column: Column<Row>) => ({
    whiteSpace: column.wrap ? 'normal' : 'nowrap',
    ...(column.wrap && { overflowWrap: 'anywhere', minWidth: { xs: 125, sm: 160 } }),
    ...(column.numeric && { fontVariantNumeric: 'tabular-nums' }),
  });

  return (
    // A wide table scrolls inside its own box, not the page. tabIndex lets the keyboard scroll it.
    <TableContainer tabIndex={0} role="region" aria-label={`${label} (scrollable)`}>
      <Table
        size="small"
        aria-label={label}
        // Less space between the columns on phones, so that small tables fit.
        sx={{
          '& th, & td': { px: { xs: 0.5, sm: 2 } },
          // The first column stays in place while the others scroll, so it is always clear which
          // row a value or a button belongs to.
          '& tr > :first-of-type': {
            position: 'sticky',
            left: 0,
            zIndex: 1,
            bgcolor: 'background.paper',
          },
        }}
      >
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell
                key={column.header}
                scope="col"
                align={column.numeric ? 'right' : 'left'}
                sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                {column.header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={rowKey(row)}>
              {columns.map((column) => (
                <TableCell
                  key={column.header}
                  align={column.numeric ? 'right' : 'left'}
                  sx={style(column)}
                >
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
