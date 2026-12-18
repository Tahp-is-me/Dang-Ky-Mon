import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { getErrorMessage } from '../api/client.js'

const NOTICE_KEY = 'admin_login_notice'

export default function LoginPage() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  // Câu thông báo do adminClient để lại khi phiên hết hạn hoặc không có quyền.
  const [error, setError] = useState(() => sessionStorage.getItem(NOTICE_KEY) || '')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    sessionStorage.removeItem(NOTICE_KEY)
  }, [])

  // Đã đăng nhập thì đi tiếp đúng khu theo vai trò.
  if (user && user.role === 'student') {
    return <Navigate to="/student/profile" replace />
  }
  if (user && user.role === 'admin') {
    return <Navigate to="/admin" replace />
  }

  // Khong chan tai khoan admin: cho phep dang nhap, chi khong vao trang sinh vien.
  if (user) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h2>Đăng nhập thành công</h2>
          <p className="muted">
            Xin chào {user.fullName || user.username} ({user.role})
          </p>
          <div className="alert">
            Tài khoản {user.role} đã được mở khóa đăng nhập. Giao diện quản trị
            chưa có trong phần này, hãy dùng trang quản trị của nhóm.
          </div>
          <button type="button" className="btn ghost block" onClick={logout}>
            Đăng xuất
          </button>
        </div>
      </div>
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    // Kiem tra nhanh o Frontend truoc khi goi Backend.
    if (!form.username.trim()) {
      setError('Vui lòng nhập tên đăng nhập')
      return
    }
    if (!form.password) {
      setError('Vui lòng nhập mật khẩu')
      return
    }

    setLoading(true)
    try {
      const logged = await login(form.username.trim(), form.password)
      if (logged.role === 'admin') {
        navigate('/admin', { replace: true })
        return
      }
      if (logged.role === 'student') {
        navigate('/student/profile', { replace: true })
        return
      }
      // Vai trò khác: không cho vào khu nào.
      logout()
      setError('Tài khoản này không có quyền truy cập hệ thống.')
      return
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-hero">
        <div className="hero-badge">Học viện Công nghệ Bưu chính Viễn thông</div>
        <h1>Hệ thống đăng ký môn học theo tín chỉ</h1>
        <p>
          Sinh viên đăng nhập để xem hồ sơ, đăng ký lớp học phần, theo dõi lịch học
          và kết quả học tập.
        </p>
        <ul className="hero-list">
          <li>✔ Kiểm tra trùng lịch theo thứ, tiết và tuần học</li>
          <li>✔ Chặn đăng ký khi chưa đạt môn tiên quyết</li>
          <li>✔ Kiểm tra sĩ số lớp trước khi gửi đăng ký</li>
        </ul>
      </div>

      <div className="login-card">
        <h2>Đăng nhập</h2>
        <p className="muted">Dùng tài khoản do nhà trường cấp</p>

        <form onSubmit={submit} className="form">
          {error && <div className="alert error">{error}</div>}
          <label className="field">
            <span>Tên đăng nhập / Mã sinh viên</span>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="Nhập mã sinh viên"
              autoComplete="username"
            />
          </label>
          <label className="field">
            <span>Mật khẩu</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Nhập mật khẩu"
              autoComplete="current-password"
            />
          </label>
          <button type="submit" className="btn primary block" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="hint">Quên mật khẩu? Liên hệ phòng đào tạo để được cấp lại.</p>
      </div>
    </div>
  )
}
