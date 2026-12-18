import { api } from '../api/adminClient'
import type { Prerequisite } from '../types'

export const prerequisitesService = {
  listByCourse(courseId: number): Promise<Prerequisite[]> {
    return api.get<Prerequisite[]>(`/courses/${courseId}/prerequisites`).then((r) => r.data)
  },
  // BE chỉ có API lấy tiên quyết theo từng môn, nên gọi cho mọi môn rồi gộp lại.
  listAll(courseIds: number[]): Promise<Prerequisite[]> {
    return Promise.all(courseIds.map((id) => this.listByCourse(id))).then((lists) => lists.flat())
  },
  add(courseId: number, prerequisiteCourseId: number): Promise<Prerequisite> {
    return api.post<Prerequisite>('/prerequisites', { courseId, prerequisiteCourseId }).then((r) => r.data)
  },
  remove(id: number): Promise<void> {
    return api.delete(`/prerequisites/${id}`).then(() => undefined)
  },
}
