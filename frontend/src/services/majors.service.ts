import { api } from '../api/adminClient'
import type { Major } from '../types'

export type MajorPayload = Pick<Major, 'majorCode' | 'majorName' | 'description'>

export const majorsService = {
  list(): Promise<Major[]> {
    return api.get<Major[]>('/admin/majors').then((r) => r.data)
  },
  create(payload: MajorPayload): Promise<Major> {
    return api.post<Major>('/admin/majors', payload).then((r) => r.data)
  },
  update(id: number, payload: MajorPayload): Promise<Major> {
    return api.put<Major>(`/admin/majors/${id}`, payload).then((r) => r.data)
  },
  // Xoá mềm (is_public = 0)
  remove(id: number): Promise<void> {
    return api.delete(`/admin/majors/${id}`).then(() => undefined)
  },
  toggleStatus(id: number): Promise<Major> {
    return api.patch<Major>(`/admin/majors/${id}/toggle-status`).then((r) => r.data)
  },
}
