import { api } from '../api/adminClient'
import type { Course, PageResponse } from '../types'

export type CoursePayload = Pick<Course, 'courseCode' | 'courseName' | 'credits' | 'description'>

export const coursesService = {
  // Chỉ trả các môn đang hoạt động (is_public = 1).
  list(): Promise<Course[]> {
    return api.get<Course[]>('/admin/courses').then((r) => r.data)
  },
  // Tìm kiếm có phân trang; isPublic=0 để xem cả môn đã ẩn.
  search(params: { keyword?: string; credits?: number; isPublic?: number; page?: number; size?: number }): Promise<PageResponse<Course>> {
    return api.get<PageResponse<Course>>('/admin/courses/search', { params }).then((r) => r.data)
  },
  create(payload: CoursePayload): Promise<Course> {
    return api.post<Course>('/admin/courses', payload).then((r) => r.data)
  },
  update(id: number, payload: CoursePayload): Promise<Course> {
    return api.put<Course>(`/admin/courses/${id}`, payload).then((r) => r.data)
  },
  remove(id: number): Promise<void> {
    return api.delete(`/admin/courses/${id}`).then(() => undefined)
  },
  toggleStatus(id: number): Promise<Course> {
    return api.patch<Course>(`/admin/courses/${id}/toggle-status`).then((r) => r.data)
  },
}
