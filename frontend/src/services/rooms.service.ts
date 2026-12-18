import { api } from '../api/adminClient'
import type { PageResponse, Room } from '../types'

export type RoomPayload = Pick<Room, 'roomCode' | 'roomName' | 'building' | 'capacity'>

export const roomsService = {
  // GET /admin/rooms chỉ trả phòng có isPublic = 1.
  list(): Promise<Room[]> {
    return api.get<Room[]>('/admin/rooms').then((r) => r.data)
  },
  // Lấy cả phòng đã ẩn: /search không truyền isPublic thì trả tất cả.
  searchAll(): Promise<Room[]> {
    return api
      .get<PageResponse<Room>>('/admin/rooms/search', { params: { page: 0, size: 500 } })
      .then((r) => r.data.content)
  },
  buildings(): Promise<string[]> {
    return api.get<string[]>('/admin/rooms/buildings').then((r) => r.data)
  },
  create(payload: RoomPayload): Promise<Room> {
    return api.post<Room>('/admin/rooms', payload).then((r) => r.data)
  },
  update(id: number, payload: RoomPayload): Promise<Room> {
    return api.put<Room>(`/admin/rooms/${id}`, payload).then((r) => r.data)
  },
  remove(id: number): Promise<void> {
    return api.delete(`/admin/rooms/${id}`).then(() => undefined)
  },
  toggleStatus(id: number): Promise<Room> {
    return api.patch<Room>(`/admin/rooms/${id}/toggle-status`).then((r) => r.data)
  },
}
