import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Layout from './components/Layout.jsx'
import { ToastProvider } from './components/ui/Toast.tsx'
import RequireAdmin from './components/routing/RequireAdmin.tsx'
import AdminLayout from './components/layout/AdminLayout.tsx'
import LoginPage from './pages/LoginPage.jsx'
import ProfilePage from './pages/student/ProfilePage.jsx'
import RegisterPage from './pages/student/RegisterPage.jsx'
import PrerequisitesPage from './pages/student/PrerequisitesPage.jsx'
import SchedulePage from './pages/student/SchedulePage.jsx'
import ResultsPage from './pages/student/ResultsPage.jsx'
import DashboardPage from './pages/admin/DashboardPage.tsx'
import AdminAccountsPage from './pages/admin/AdminAccountsPage.tsx'
import StudentsPage from './pages/admin/StudentsPage.tsx'
import LecturersPage from './pages/admin/LecturersPage.tsx'
import MajorsPage from './pages/admin/MajorsPage.tsx'
import CoursesPage from './pages/admin/CoursesPage.tsx'
import MajorCoursesPage from './pages/admin/MajorCoursesPage.tsx'
import SemestersPage from './pages/admin/SemestersPage.tsx'
import RoomsPage from './pages/admin/RoomsPage.tsx'
import SectionsPage from './pages/admin/SectionsPage.tsx'
import SchedulesPage from './pages/admin/SchedulesPage.tsx'
import AdminPrerequisitesPage from './pages/admin/PrerequisitesPage.tsx'
import GradesPage from './pages/admin/GradesPage.tsx'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/student/profile" replace />} />

        {/* Khu sinh viên */}
        <Route path="/student" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/student/profile" replace />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="prerequisites" element={<PrerequisitesPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="results" element={<ResultsPage />} />
        </Route>

        {/* Khu quản trị: dùng chung trang đăng nhập /login, chỉ role admin đi tiếp */}
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="tai-khoan" element={<AdminAccountsPage />} />
          <Route path="sinh-vien" element={<StudentsPage />} />
          <Route path="giang-vien" element={<LecturersPage />} />
          <Route path="nganh-hoc" element={<MajorsPage />} />
          <Route path="mon-hoc" element={<CoursesPage />} />
          <Route path="chuong-trinh-dao-tao" element={<MajorCoursesPage />} />
          <Route path="hoc-ky" element={<SemestersPage />} />
          <Route path="phong-hoc" element={<RoomsPage />} />
          <Route path="lop-hoc-phan" element={<SectionsPage />} />
          <Route path="lich-hoc" element={<SchedulesPage />} />
          <Route path="mon-tien-quyet" element={<AdminPrerequisitesPage />} />
          <Route path="diem-bao-cao" element={<GradesPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ToastProvider>
  )
}
