import { api } from '../api/adminClient'
import type { UserAccount } from '../types'

// Tài khoản người dùng (dùng để khoá/mở khoá sinh viên).
export const usersService = {
  list(): Promise<UserAccount[]> {
    return api.get<UserAccount[]>('/admin/users').then((r) => r.data)
  },
  updateStatus(id: number, status: 'active' | 'locked'): Promise<UserAccount> {
    return api.patch<UserAccount>(`/admin/users/${id}/status`, { status }).then((r) => r.data)
  },
}
