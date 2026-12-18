// Các hàm kiểm tra dữ liệu dùng chung cho mọi form.
// Quy tắc nhóm: kiểm tra hết ở frontend rồi mới gọi API.

export function trim(value: string | null | undefined): string {
  return (value ?? '').trim()
}

// Trả về câu lỗi nếu để trống.
export function requiredError(value: string | number | null | undefined, label: string): string | undefined {
  if (value === null || value === undefined) return `${label} không được để trống`
  if (typeof value === 'string' && value.trim() === '') return `${label} không được để trống`
  return undefined
}

// Email đúng định dạng cơ bản.
export function emailError(value: string, label = 'Email'): string | undefined {
  const v = value.trim()
  if (!v) return `${label} không được để trống`
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return `${label} không đúng định dạng`
  return undefined
}

// Số điện thoại Việt Nam: chỉ chữ số, 10 số, bắt đầu bằng 0.
export function phoneError(value: string): string | undefined {
  const v = value.trim()
  if (!v) return 'Số điện thoại không được để trống'
  if (!/^\d+$/.test(v)) return 'Số điện thoại chỉ được chứa chữ số'
  if (v.length !== 10) return 'Số điện thoại phải có đúng 10 chữ số'
  if (!v.startsWith('0')) return 'Số điện thoại phải bắt đầu bằng 0'
  return undefined
}

// Số nguyên dương (credits, capacity, max_capacity).
export function positiveIntError(value: string | number | null | undefined, label: string): string | undefined {
  if (value === null || value === undefined || value === '') return `${label} không được để trống`
  const n = Number(value)
  if (!Number.isInteger(n)) return `${label} phải là số nguyên`
  if (n <= 0) return `${label} phải lớn hơn 0`
  return undefined
}

// Điểm: 0.00 - 10.00, tối đa 2 chữ số thập phân.
export function scoreError(value: string): string | undefined {
  const v = value.trim().replace(',', '.')
  if (!v) return 'Điểm không được để trống'
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return 'Điểm phải là số, tối đa 2 chữ số thập phân'
  const n = Number(v)
  if (Number.isNaN(n) || n < 0 || n > 10) return 'Điểm phải trong khoảng 0.00 đến 10.00'
  return undefined
}

export function hasError(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some((message) => Boolean(message))
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

// Ngày kiểu Việt Nam: dd/mm/yyyy.
export function formatDate(value?: string | null): string {
  if (!value) return ''
  // Chuỗi chỉ có ngày thì đọc trực tiếp để không lệch múi giờ.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-')
    return `${d}/${m}/${y}`
  }
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`
}

// Ngày và giờ kiểu Việt Nam, giờ 24 tiếng: dd/mm/yyyy hh:mm.
export function formatDateTime(value?: string | null): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

// "2026-01-05T08:00" (input datetime-local) -> gửi nguyên dạng ISO, backend tự đọc.
export function toInputDateTime(value?: string | null): string {
  if (!value) return ''
  return value.length >= 16 ? value.slice(0, 16) : value
}
