// Danh sách trạng thái học tập dùng chung cho các trang quản trị.
// BE lưu trạng thái dạng chuỗi nên FE tự quy định danh sách này.
export interface AcademicStatusOption {
  value: string
  label: string
}

export const ACADEMIC_STATUS_OPTIONS: AcademicStatusOption[] = [
  { value: 'studying', label: 'Đang học' },
  { value: 'reserved', label: 'Bảo lưu' },
  { value: 'graduated', label: 'Đã tốt nghiệp' },
  { value: 'dropped', label: 'Thôi học' },
]

export function academicStatusLabel(value?: string | null): string {
  const found = ACADEMIC_STATUS_OPTIONS.find((item) => item.value === value)
  return found ? found.label : value || 'Chưa cập nhật'
}
