import { api } from '../api/adminClient'
import type { Lecturer, PageResponse } from '../types'

export type LecturerPayload = Pick<Lecturer, 'lecturerCode' | 'fullName' | 'email' | 'department'>

export const lecturersService = {
  list(): Promise<Lecturer[]> {
    return api.get<Lecturer[]>('/admin/lecturers').then((r) => r.data)
  },
  // Lấy cả giảng viên đã ẩn: API danh sách chỉ trả isPublic = 1,
  // còn API tìm kiếm trả tất cả khi không truyền isPublic.
  listAll(): Promise<Lecturer[]> {
    return api
      .get<PageResponse<Lecturer>>('/admin/lecturers/search', { params: { page: 0, size: 1000 } })
      .then((r) => r.data.content)
  },
  // Danh sách bộ môn (chuỗi tự do) để làm dropdown lọc.
  departments(): Promise<string[]> {
    return api.get<string[]>('/admin/lecturers/departments').then((r) => r.data)
  },
  create(payload: LecturerPayload): Promise<Lecturer> {
    return api.post<Lecturer>('/admin/lecturers', payload).then((r) => r.data)
  },
  update(id: number, payload: LecturerPayload): Promise<Lecturer> {
    return api.put<Lecturer>(`/admin/lecturers/${id}`, payload).then((r) => r.data)
  },
  // Chỉ ẩn giảng viên (is_public = 0), không xoá cứng.
  remove(id: number): Promise<void> {
    return api.delete(`/admin/lecturers/${id}`).then(() => undefined)
  },
  toggleStatus(id: number): Promise<Lecturer> {
    return api.patch<Lecturer>(`/admin/lecturers/${id}/toggle-status`).then((r) => r.data)
  },
}
