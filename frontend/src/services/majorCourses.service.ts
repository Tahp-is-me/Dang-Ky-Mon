import { api } from '../api/adminClient'
import type { CourseType, MajorCourseRow } from '../types'

export const majorCoursesService = {
  // GET trả entity lồng { id, major, course, courseType }.
  listByMajor(majorId: number, courseType?: CourseType): Promise<MajorCourseRow[]> {
    return api
      .get<MajorCourseRow[]>(`/admin/major-courses/major/${majorId}`, {
        params: courseType ? { courseType } : undefined,
      })
      .then((r) => r.data)
  },
  add(majorId: number, courseId: number, courseType: CourseType): Promise<MajorCourseRow> {
    return api.post<MajorCourseRow>('/admin/major-courses', { majorId, courseId, courseType }).then((r) => r.data)
  },
  updateType(id: number, courseType: CourseType): Promise<MajorCourseRow> {
    return api.put<MajorCourseRow>(`/admin/major-courses/${id}`, { courseType }).then((r) => r.data)
  },
  remove(id: number): Promise<void> {
    return api.delete(`/admin/major-courses/${id}`).then(() => undefined)
  },
}
