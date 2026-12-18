import type { ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  width?: string
  align?: 'left' | 'center' | 'right'
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  loading?: boolean
  error?: string | null
  emptyText?: string
  onRetry?: () => void
}

// Một bảng cấu hình theo cột, dùng cho mọi trang quản trị.
// Có sẵn trạng thái: đang tải, lỗi, rỗng.
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  emptyText = 'Chưa có dữ liệu',
  onRetry,
}: DataTableProps<T>) {
  if (loading) {
    return <div className="state state-loading">Đang tải dữ liệu...</div>
  }
  if (error) {
    return (
      <div className="state state-error">
        <p>{error}</p>
        {onRetry && (
          <button type="button" className="btn btn-sm" onClick={onRetry}>
            Thử lại
          </button>
        )}
      </div>
    )
  }
  if (rows.length === 0) {
    return <div className="state state-empty">{emptyText}</div>
  }
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={{ width: col.width, textAlign: col.align ?? 'left' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((col) => (
                <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                  {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
