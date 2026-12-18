import { api } from '../api/adminClient'
import type { Section, SectionStatus } from '../types'

export interface SectionFilters {
  semesterId?: number
  courseId?: number
  lecturerId?: number
  majorId?: number
  status?: SectionStatus | ''
  keyword?: string
}

export interface CreateSectionPayload {
  sectionCode: string
  courseId: number
  semesterId: number
  lecturerId: number
  maxCapacity: number
}

export interface UpdateSectionPayload {
  sectionCode: string
  lecturerId: number
  maxCapacity: number
  status: SectionStatus
}

export const sectionsService = {
  // Danh sách đầy đủ (BE trả List khi không truyền page/size).
  list(filters: SectionFilters = {}): Promise<Section[]> {
    return api
      .get<Section[]>('/admin/sections', { params: cleanParams(filters) })
      .then((r) => r.data)
  },
  create(payload: CreateSectionPayload): Promise<Section> {
    return api.post<Section>('/admin/sections', payload).then((r) => r.data)
  },
  update(id: number, payload: UpdateSectionPayload): Promise<Section> {
    return api.put<Section>(`/admin/sections/${id}`, payload).then((r) => r.data)
  },
  // Xoá mềm: BE đặt is_public = 0 và status = 'cancelled'.
  remove(id: number): Promise<void> {
    return api.delete(`/admin/sections/${id}`).then(() => undefined)
  },
}

function cleanParams<T extends object>(input: T): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  Object.entries(input).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') out[key] = value as string | number
  })
  return out
}
