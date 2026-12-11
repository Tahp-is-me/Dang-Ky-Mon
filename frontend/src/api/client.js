import axios from 'axios'

/**
 * Cau hinh axios cho backend cua nhom (Spring Boot, http://localhost:8080).
 * Vite proxy /api -> http://localhost:8080 (xem vite.config.js) nen khi dev khong bi loi CORS.
 * Backend chi tra mot token JWT (song 1 ngay), khong co refresh token.
 */
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' }
})

export const TOKEN_KEY = 'cr_token'
export const USER_KEY = 'cr_user'

/** Xoa phien dang nhap o trinh duyet. */
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const isLogin = (error.config?.url || '').includes('/auth/login')
    // Backend tra 403 khi thieu token / token het han => coi nhu het phien dang nhap.
    if ((status === 401 || status === 403) && !isLogin && localStorage.getItem(TOKEN_KEY)) {
      clearSession()
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// Backend chua tra thong bao loi chi tiet (body chi co status/error/path),
// nen doi sang cau tieng Viet theo API dang goi hoac theo ma loi.
const MESSAGE_BY_API = [
  ['/auth/login', 'Tên đăng nhập hoặc mật khẩu không chính xác.'],
  ['/auth/profile', 'Không lưu được thông tin. Email hoặc số điện thoại có thể đã được tài khoản khác dùng.'],
  ['/auth/change-password', 'Không đổi được mật khẩu. Kiểm tra lại mật khẩu hiện tại.'],
  ['/student/enrollments', 'Không thực hiện được. Lớp có thể hết chỗ, trùng lịch, trùng môn, thiếu môn tiên quyết hoặc học kỳ đã đóng đăng ký.']
]

const MESSAGE_BY_STATUS = {
  400: 'Dữ liệu gửi lên không hợp lệ.',
  403: 'Phiên đăng nhập đã hết hạn hoặc bạn không có quyền dùng chức năng này.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Trạng thái dữ liệu đã thay đổi, vui lòng tải lại.',
  500: 'Máy chủ báo lỗi. Vui lòng thử lại.'
}

export function getErrorMessage(error) {
  if (!error) return 'Có lỗi xảy ra'
  const data = error.response?.data
  if (typeof data === 'string' && data.trim()) return data
  if (data?.message) return data.message
  if (error.code === 'ERR_NETWORK') {
    return 'Không kết nối được backend. Hãy chạy backend ở cổng 8080.'
  }
  const url = error.config?.url || ''
  const matched = MESSAGE_BY_API.find(([path]) => url.includes(path))
  return matched ? matched[1] : MESSAGE_BY_STATUS[error.response?.status] || 'Có lỗi xảy ra'
}

export default client
