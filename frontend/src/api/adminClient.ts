import axios, { AxiosError } from 'axios'
import { clearSession, getToken, setLoginNotice } from '../auth/session'

// Base URL: khi chạy dev để trống -> Vite proxy '/api' sang http://localhost:8080.
// Khi build production đặt VITE_API_URL, ví dụ http://localhost:8080/api
const baseURL = import.meta.env.VITE_API_URL || '/api'

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

// Gắn JWT vào mọi request nếu đã đăng nhập.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Tránh chuyển trang nhiều lần khi nhiều request cùng lỗi.
let redirectingToLogin = false

// 401 (hết hạn) và 403 (token không có quyền admin) đều xoá token rồi về trang đăng nhập.
function forceReLogin(message: string) {
  clearSession()

  // Đang ở trang đăng nhập thì để trang tự báo lỗi, không chuyển trang nữa.
  if (window.location.pathname === '/login') return
  if (redirectingToLogin) return

  setLoginNotice(message)
  redirectingToLogin = true
  window.location.href = '/login'
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status
    if (status === 401) {
      forceReLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
    } else if (status === 403) {
      forceReLogin('Tài khoản đang dùng không có quyền quản trị. Vui lòng đăng nhập lại bằng tài khoản admin.')
    }
    return Promise.reject(error)
  },
)

// Lấy đúng thông báo lỗi của backend, không dùng câu chung.
// Spring trả { status, error, message, path } vì đã bật include-message.
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    // 401/403 đã được chuyển về trang đăng nhập ở interceptor phía trên.
    if (status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này'
    }
    if (status === 401) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    }
    const data = error.response?.data as { message?: string; error?: string } | string | undefined
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object' && data.message) return data.message
    if (status && status >= 500) {
      return 'Máy chủ không phản hồi hoặc gặp sự cố. Kiểm tra backend đã chạy chưa.'
    }
    if (error.response) {
      return `Lỗi từ máy chủ (mã ${status})`
    }
    return 'Không kết nối được máy chủ. Kiểm tra backend đã chạy chưa.'
  }
  if (error instanceof Error && error.message) return error.message
  return 'Đã xảy ra lỗi không xác định'
}
