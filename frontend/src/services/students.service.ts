import { api } from '../api/adminClient'
import type { CreateStudentPayload, Student } from '../types'

// Sinh viên. Không xoá cứng: BE chỉ đổi is_public.
export const studentsService = {
  list(): Promise<Student[]> {
    return api.get<Student[]>('/admin/students').then((r) => r.data)
  },
  create(payload: CreateStudentPayload): Promise<{ message: string; username: string; defaultPassword: string }> {
    return api.post('/admin/students', payload).then((r) => r.data)
  },
  // BE chỉ nhận majorId và academicStatus qua query param.
  update(id: number, majorId?: number, academicStatus?: string): Promise<Student> {
    const params: Record<string, string | number> = {}
    if (majorId != null) params.majorId = majorId
    if (academicStatus) params.academicStatus = academicStatus
    return api.put<Student>(`/admin/students/${id}`, null, { params }).then((r) => r.data)
  },
  softDelete(id: number): Promise<void> {
    return api.delete(`/admin/students/${id}`).then(() => undefined)
  },
  toggleStatus(id: number): Promise<Student> {
    return api.patch<Student>(`/admin/students/${id}/toggle-status`).then((r) => r.data)
  },
}
