import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DataTable, type Column } from './data-table';

interface Row { id: string; name: string; amount: number }
const rows: readonly Row[] = [
  { id: '1', name: 'Ayu', amount: 150000 },
  { id: '2', name: 'Rizky', amount: 245000 },
];
const columns: readonly Column<Row>[] = [
  { key: 'name', header: 'Therapist', render: (r) => r.name },
  { key: 'amount', header: 'Amount', align: 'right', render: (r) => String(r.amount) },
];

describe('DataTable', () => {
  it('renders headers and all rows', () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(screen.getAllByRole('row')).toHaveLength(3); // header + 2 rows
    expect(screen.getByText('Ayu')).toBeInTheDocument();
  });

  it('shows the empty message instead of a table when there are no rows', () => {
    render(<DataTable columns={columns} rows={[]} rowKey={(r) => r.id} emptyMessage="No bookings match." />);
    expect(screen.getByText('No bookings match.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders mobile cards when provided', () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} mobileCard={(r) => <div>Mobile {r.name}</div>} />);
    expect(screen.getByText('Mobile Ayu')).toBeInTheDocument();
    expect(screen.getByText('Mobile Rizky')).toBeInTheDocument();
  });

  it('applies the dark header styling for financial tables', () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} darkHeader />);
    expect(screen.getAllByRole('columnheader')[0].closest('tr')).toHaveClass('bg-sapphire');
  });

  it('aligns numeric columns to the right with tabular figures', () => {
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />);
    expect(screen.getByText('150000')).toHaveClass('tabular');
  });
});
