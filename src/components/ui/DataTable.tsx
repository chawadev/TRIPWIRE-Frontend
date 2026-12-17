import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  className?: string
  align?: 'left' | 'right' | 'center'
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  onRowClick?: (row: T) => void
  emptyMessage?: string
}

export function DataTable<T>({ columns, rows, rowKey, onRowClick, emptyMessage = 'No records found.' }: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-divider">
            {columns.map(col => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted first:pl-5 last:pr-5
                  ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''} ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
            {onRowClick && <th className="w-8" />}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length + 1} className="px-5 py-10 text-center text-[13px] text-ink-muted">
                {emptyMessage}
              </td>
            </tr>
          )}
          {rows.map(row => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-divider/70 transition-colors last:border-0
                ${onRowClick ? 'cursor-pointer hover:bg-canvas/70' : ''}`}
            >
              {columns.map(col => (
                <td
                  key={col.key}
                  className={`px-4 py-3.5 align-middle text-[13.5px] text-ink first:pl-5 last:pr-5
                    ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''} ${col.className ?? ''}`}
                >
                  {col.render(row)}
                </td>
              ))}
              {onRowClick && (
                <td className="pr-4">
                  <ChevronRight size={15} className="text-ink-muted/50 transition-transform group-hover:translate-x-0.5" />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
