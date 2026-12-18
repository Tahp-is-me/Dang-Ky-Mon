import { api } from '../api/adminClient'
import type { Schedule } from '../types'

export interface CreateSchedulePayload {
  sectionId: number
  roomId: number
  dayOfWeek: number
  startPeriod: number
  endPeriod: number
  startWeek: number
  endWeek: number
}

export const schedulesService = {
  listBySection(sectionId: number): Promise<Schedule[]> {
    return api.get<Schedule[]>(`/admin/sections/${sectionId}/schedules`).then((r) => r.data)
  },
  // BE chỉ có API lịch học theo từng lớp, không có API trả toàn bộ lịch.
  // Vì vậy trang xếp lịch gọi API này cho từng lớp đang hiện rồi gộp lại.
  async listAll(sectionIds: number[]): Promise<Schedule[]> {
    const lists = await Promise.all(sectionIds.map((id) => schedulesService.listBySection(id)))
    return lists.flat()
  },
  create(payload: CreateSchedulePayload): Promise<Schedule> {
    return api.post<Schedule>('/admin/schedules', payload).then((r) => r.data)
  },
}
