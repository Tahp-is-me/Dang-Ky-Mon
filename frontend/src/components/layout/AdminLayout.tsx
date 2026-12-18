import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ADMIN_NAV } from '../../config/adminNav'
import { getCurrentAdmin } from '../../auth/session'
import { useAuth } from '../../context/AuthContext.jsx'
// Chỉ nạp CSS admin khi vào khu quản trị để không đè giao diện sinh viên/đăng nhập.
import '../../styles/admin.css'

// Khung chung của trang quản trị: sidebar menu + header + vùng nội dung.
export default function AdminLayout() {
  const navigate = useNavigate()
  // Dùng chung logout với trang sinh viên để xoá cả token lẫn trạng thái đăng nhập trong React.
  const { logout } = useAuth()
  const admin = getCurrentAdmin()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Đóng menu tài khoản khi bấm ra ngoài hoặc nhấn phím Esc.
  useEffect(() => {
    if (!menuOpen) return
    function handleClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [menuOpen])

  // Đăng xuất: xoá phiên đăng nhập rồi về trang đăng nhập.
  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <div className="adm-brand">
          <strong>Quản lý</strong>
        </div>
        <nav className="adm-nav">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="adm-main">
        <header className="adm-header">
          <div className="adm-user-menu" ref={menuRef}>
            <button
              type="button"
              className="adm-user-trigger"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="adm-avatar">{(admin?.fullName || 'A').charAt(0).toUpperCase()}</span>
              <span className="adm-user-name">{admin?.fullName}</span>
              <span className="adm-caret" aria-hidden="true">
                ▾
              </span>
            </button>

            {menuOpen && (
              <div className="adm-user-pop" role="menu">
                <div className="adm-user-pop-info">
                  <span className="adm-user-pop-label">Tài khoản đăng nhập</span>
                  <strong>{admin?.username}</strong>
                  <small>Vai trò: Quản trị viên</small>
                </div>
                <button type="button" className="adm-user-pop-logout" role="menuitem" onClick={handleLogout}>
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="adm-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
