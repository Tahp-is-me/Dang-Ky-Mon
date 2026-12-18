// Cấu hình menu sidebar admin. Chỉ dùng cho role admin.
export interface AdminNavItem {
  path: string
  label: string
  end?: boolean
}

export const ADMIN_NAV: AdminNavItem[] = [
  { path: '/admin', label: 'Tổng quan', end: true },
  { path: '/admin/tai-khoan', label: 'Tài khoản admin' },
  { path: '/admin/sinh-vien', label: 'Sinh viên' },
  { path: '/admin/giang-vien', label: 'Giảng viên' },
  { path: '/admin/nganh-hoc', label: 'Ngành học' },
  { path: '/admin/mon-hoc', label: 'Môn học' },
  { path: '/admin/chuong-trinh-dao-tao', label: 'Chương trình đào tạo' },
  { path: '/admin/hoc-ky', label: 'Học kỳ' },
  { path: '/admin/phong-hoc', label: 'Phòng học' },
  { path: '/admin/lop-hoc-phan', label: 'Lớp học phần' },
  { path: '/admin/lich-hoc', label: 'Lịch học' },
  { path: '/admin/mon-tien-quyet', label: 'Môn tiên quyết' },
  { path: '/admin/diem-bao-cao', label: 'Điểm & báo cáo' },
]
