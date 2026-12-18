import type { CurrentUser, JwtResponse } from '../types'

// Dùng chung phiên đăng nhập với frontend sinh viên (api/client.js).
// Nhờ vậy đăng nhập ở trang /login dùng được cho cả admin và sinh viên.
const TOKEN_KEY = 'cr_token'
const USER_KEY = 'cr_user'
// Câu thông báo chuyển sang trang đăng nhập (hết hạn hoặc không có quyền).
const NOTICE_KEY = 'admin_login_notice'

export interface StoredAdmin {
  id: number
  username: string
  fullName: string
  role: string
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getCurrentAdmin(): StoredAdmin | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as StoredAdmin
  } catch {
    return null
  }
}

export function saveSession(jwt: JwtResponse, user?: CurrentUser): void {
  localStorage.setItem(TOKEN_KEY, jwt.token)
  const admin: StoredAdmin = {
    id: jwt.id,
    username: jwt.username,
    fullName: user?.fullName || jwt.username,
    role: jwt.role,
  }
  localStorage.setItem(USER_KEY, JSON.stringify(admin))
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

// Lưu câu thông báo để trang đăng nhập hiện ra một lần.
export function setLoginNotice(message: string): void {
  sessionStorage.setItem(NOTICE_KEY, message)
}

export function peekLoginNotice(): string | null {
  return sessionStorage.getItem(NOTICE_KEY)
}

export function clearLoginNotice(): void {
  sessionStorage.removeItem(NOTICE_KEY)
}

// Chỉ coi là hợp lệ khi có token VÀ role là admin.
export function isAdminLoggedIn(): boolean {
  return Boolean(getToken()) && getCurrentAdmin()?.role === 'admin'
}
