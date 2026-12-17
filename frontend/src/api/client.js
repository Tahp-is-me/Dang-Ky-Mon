import axios from 'axios'

/**
 * Cau hinh axios cho backend cua nhom (Spring Boot, http://localhost:8080).
 * Vite proxy /api -> http://localhost:8080 (xem vite.config.js) nen khi dev khong bi loi CORS.
 * Backend tra { token, type, id, username, role } khi dang nhap.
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
    // Backend tra 401/403 khi thieu token / token het han => coi nhu het phien dang nhap.
    if ((status === 401 || status === 403) && !isLogin && localStorage.getItem(TOKEN_KEY)) {
      clearSession()
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// Backend co the tra message tieng Viet khong dau hoac co dau. Doi sang cau de hien thi.
const BACKEND_MESSAGE_RULES = [
  [/ten dang nhap hoac mat khau khong (dung|chinh xac)/i, () => 'Tên đăng nhập hoặc mật khẩu không đúng.'],
  [/tên đăng nhập hoặc mật khẩu không (đúng|chính xác)/i, () => 'Tên đăng nhập hoặc mật khẩu không đúng.'],
  [/tai khoan (cua ban )?da bi khoa.*/i, () => 'Tài khoản đã bị khoá hoặc ngừng hoạt động. Vui lòng liên hệ quản trị viên.'],
  [/tài khoản.*(bị khóa|bị khoá|ngừng hoạt động)/i, () => 'Tài khoản đã bị khoá hoặc ngừng hoạt động. Vui lòng liên hệ quản trị viên.'],
  [/tai khoan chua duoc kich hoat/i, () => 'Tài khoản chưa được kích hoạt. Vui lòng liên hệ quản trị viên.'],
  [/ban can dang nhap de tiep tuc/i, () => 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.'],
  [/ban khong co quyen thuc hien/i, () => 'Bạn không có quyền dùng chức năng này.'],
  [/ban chi duoc (cap nhat thong tin|doi mat khau) cua chinh minh/i, () => 'Bạn chỉ được thay đổi thông tin của chính mình.'],
  [/mat khau cu khong (dung|chinh xac)/i, () => 'Mật khẩu hiện tại không đúng.'],
  [/mật khẩu cũ không chính xác/i, () => 'Mật khẩu hiện tại không đúng.'],
  [/mat khau moi phai khac mat khau cu/i, () => 'Mật khẩu mới phải khác mật khẩu cũ.'],
  [/mat khau moi phai (co it nhat|tu) (\d+) ky tu/i, (m, n) => `Mật khẩu mới phải có ít nhất ${n} ký tự.`],
  [/mật khẩu mới phải từ (\d+) ký tự/i, (m, n) => `Mật khẩu mới phải có ít nhất ${n} ký tự.`],
  [/email da duoc su dung( boi tai khoan khac)?/i, () => 'Email đã được tài khoản khác dùng.'],
  [/email đã được sử dụng/i, () => 'Email đã được tài khoản khác dùng.'],
  [/so dien thoai da duoc su dung( boi tai khoan khac)?/i, () => 'Số điện thoại đã được tài khoản khác dùng.'],
  [/số điện thoại đã được sử dụng/i, () => 'Số điện thoại đã được tài khoản khác dùng.'],
  [/hoc ky hien tai chua mo cong dang ky/i, () => 'Học kỳ hiện tại chưa mở cổng đăng ký tín chỉ.'],
  [/hoc ky nay khong phai hoc ky hien tai/i, () => 'Lớp này thuộc học kỳ cũ, không đăng ký được.'],
  [/lop hoc phan nay (da ngung su dung|da dong dang ky)/i, () => 'Lớp học phần này đã đóng, không đăng ký được.'],
  [/^mon (.*) khong thuoc chuong trinh dao tao/i, (m, ten) => `Môn ${ten} không thuộc chương trình đào tạo của ngành bạn.`],
  [/^ban chua hoan thanh mon tien quyet: (.*)/i, (m, ds) => `Bạn chưa đạt môn tiên quyết: ${ds}.`],
  [/^lop (\S+) da du si so/i, (m, lop) => `Lớp ${lop} đã đủ sĩ số.`],
  [/^ban da dang ky mon (.*) trong hoc ky nay/i, (m, ten) => `Bạn đã đăng ký môn ${ten} trong học kỳ này.`],
  [/chua co hoc ky nao duoc kich hoat/i, () => 'Chưa có học kỳ nào được kích hoạt.'],
  [/hiện chưa có học kỳ nào được kích hoạt/i, () => 'Chưa có học kỳ nào được kích hoạt.'],
  [/tai khoan nay (khong phai sinh vien|khong co ho so sinh vien)/i, () => 'Tài khoản này không có hồ sơ sinh viên.'],
  [/du lieu bi trung hoac dang duoc su dung/i, () => 'Dữ liệu bị trùng hoặc đang được dùng ở chỗ khác.']
]

function translateBackendMessage(message) {
  if (typeof message !== 'string' || !message.trim()) return null
  for (const [pattern, replace] of BACKEND_MESSAGE_RULES) {
    if (pattern.test(message)) return message.replace(pattern, replace)
  }
  return message
}

const MESSAGE_BY_API = [
  ['/auth/profile', 'Không lưu được thông tin. Email hoặc số điện thoại có thể đã được tài khoản khác dùng.'],
  ['/auth/change-password', 'Không đổi được mật khẩu. Kiểm tra lại mật khẩu hiện tại.'],
  ['/student/enrollments', 'Không thực hiện được. Lớp có thể hết chỗ, trùng lịch, trùng môn, thiếu môn tiên quyết hoặc học kỳ đã đóng đăng ký.']
]

const MESSAGE_BY_STATUS = {
  400: 'Dữ liệu gửi lên không hợp lệ.',
  401: 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.',
  403: 'Phiên đăng nhập đã hết hạn hoặc bạn không có quyền dùng chức năng này.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Trạng thái dữ liệu đã thay đổi, vui lòng tải lại.',
  500: 'Máy chủ báo lỗi. Vui lòng thử lại.'
}

export function getErrorMessage(error) {
  if (!error) return 'Có lỗi xảy ra'
  if (error.code === 'ERR_NETWORK') {
    return 'Không kết nối được backend. Hãy chạy backend ở cổng 8080.'
  }
  const data = error.response?.data
  if (typeof data === 'string' && data.trim()) return data
  const fromBackend = translateBackendMessage(data?.message)
  if (fromBackend) return fromBackend

  const status = error.response?.status
  const url = error.config?.url || ''

  // Backend tra 500 khong kem message khi sai thong tin dang nhap hoac tai khoan bi khoa.
  if (url.includes('/auth/login')) {
    if (status === 400) return 'Vui lòng nhập tên đăng nhập và mật khẩu.'
    return 'Đăng nhập thất bại. Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khoá.'
  }

  const matched = MESSAGE_BY_API.find(([path]) => url.includes(path))
  if (matched && (status === 400 || status === 409 || status === 500)) return matched[1]
  return MESSAGE_BY_STATUS[status] || 'Có lỗi xảy ra'
}

export default client
