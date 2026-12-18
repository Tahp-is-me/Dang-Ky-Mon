import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { isAdminLoggedIn } from '../../auth/session'

// Chặn route: không có token hoặc role khác admin thì đẩy về trang đăng nhập.
export default function RequireAdmin({ children }: { children: ReactNode }) {
  if (!isAdminLoggedIn()) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
