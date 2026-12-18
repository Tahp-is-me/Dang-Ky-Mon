interface PaginationProps {
  page: number // bắt đầu từ 0
  totalPages: number
  totalElements?: number
  onChange: (page: number) => void
}

// Phân trang dùng chung, khớp quy ước page 0-based của Spring.
export default function Pagination({ page, totalPages, totalElements, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return totalElements != null ? <div className="pagination-note">Tổng: {totalElements} bản ghi</div> : null
  }
  return (
    <div className="pagination">
      <button type="button" className="btn btn-sm" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Trang trước
      </button>
      <span>
        Trang {page + 1} / {totalPages}
        {totalElements != null ? ` — ${totalElements} bản ghi` : ''}
      </span>
      <button
        type="button"
        className="btn btn-sm"
        disabled={page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
      >
        Trang sau
      </button>
    </div>
  )
}
