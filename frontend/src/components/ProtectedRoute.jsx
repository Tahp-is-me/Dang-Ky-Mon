import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

/** Chi cho tai khoan sinh vien vao cac trang /student/*. */
export default function ProtectedRoute({ children }) {
  const { user } = useAuth()
  if (!user || user.role !== 'student') {
    return <Navigate to="/login" replace />
  }
  return children
}
