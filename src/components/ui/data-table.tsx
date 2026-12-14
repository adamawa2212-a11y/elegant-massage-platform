import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface Column<T> {
  readonly key: string;
  readonly header: string;
  readonly render: (row: T) => ReactNode;
  readonly className?: string;
  readonly align?: 'left' | 'right';
}

export interface DataTableProps<T> {
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  darkHeader?: boolean;
  emptyMessage?: string;
  mobileCard?: (row: T) => ReactNode;
  className?: string;
}

/** Responsive table: full table on md+, stacked cards on mobile. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  darkHeader = false,
  emptyMessage = 'No records found.',
  mobileCard,
  className,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div className={cn('rounded-card border border-hairline bg-surface px-6 py-12 text-center text-sm text-muted', className)}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={cn('overflow-hidden rounded-card border border-hairline bg-surface shadow-elevated', className)}>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className={cn('border-b border-hairline', darkHeader ? 'bg-sapphire text-white' : 'bg-canvas text-slate')}>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider',
                    col.align === 'right' && 'text-right',
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-b border-hairline last:border-0 hover:bg-canvas/60">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn('px-5 py-4 align-middle', col.align === 'right' && 'text-right tabular', col.className)}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mobileCard && <div className="divide-y divide-hairline md:hidden">{rows.map((row) => <div key={rowKey(row)} className="p-4">{mobileCard(row)}</div>)}</div>}
    </div>
  );
}
