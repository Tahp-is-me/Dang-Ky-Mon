import { api } from '../api/adminClient'
import type { Semester } from '../types'

export type SemesterPayload = Pick<
  Semester,
  'semesterCode' | 'semesterName' | 'startDate' | 'endDate' | 'registrationStart' | 'registrationEnd' | 'isActive'
>

export const semestersService = {
  list(): Promise<Semester[]> {
    return api.get<Semester[]>('/admin/semesters').then((r) => r.data)
  },
  active(): Promise<Semester> {
    return api.get<Semester>('/admin/semesters/active').then((r) => r.data)
  },
  create(payload: SemesterPayload): Promise<Semester> {
    return api.post<Semester>('/admin/semesters', payload).then((r) => r.data)
  },
  update(id: number, payload: SemesterPayload): Promise<Semester> {
    return api.put<Semester>(`/admin/semesters/${id}`, payload).then((r) => r.data)
  },
  // Kích hoạt học kỳ; BE tự tắt các học kỳ khác.
  activate(id: number): Promise<Semester> {
    return api.patch<Semester>(`/admin/semesters/${id}/activate`).then((r) => r.data)
  },
  remove(id: number): Promise<void> {
    return api.delete(`/admin/semesters/${id}`).then(() => undefined)
  },
  toggleStatus(id: number): Promise<Semester> {
    return api.patch<Semester>(`/admin/semesters/${id}/toggle-status`).then((r) => r.data)
  },
}
