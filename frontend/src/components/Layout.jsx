import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const studentMenu = [
  { to: '/student/profile', label: 'Hồ sơ cá nhân', icon: '👤' },
  { to: '/student/register', label: 'Đăng ký môn học', icon: '📝' },
  { to: '/student/prerequisites', label: 'Môn học tiên quyết', icon: '📚' },
  { to: '/student/schedule', label: 'Lịch học', icon: '📅' },
  { to: '/student/results', label: 'Kết quả học tập', icon: '📊' }
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">PT</div>
          <div>
            <strong>PTIT Course</strong>
            <span>Đăng ký tín chỉ</span>
          </div>
        </div>
        <nav className="menu">
          {studentMenu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => isActive ? 'menu-item active' : 'menu-item'}
            >
              <span className="menu-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="version">Cổng sinh viên</span>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1>Cổng sinh viên</h1>
            <p className="muted">Hệ thống đăng ký môn học theo tín chỉ</p>
          </div>
          <div className="user-box">
            <div className="avatar">{(user?.fullName || user?.username || 'U').charAt(0)}</div>
            <div className="user-meta">
              <strong>{user?.fullName || user?.username}</strong>
              <span>SV: {user?.username}</span>
            </div>
            <button type="button" className="btn ghost sm" onClick={handleLogout}>Đăng xuất</button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
