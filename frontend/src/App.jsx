import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Layout from './components/Layout.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProfilePage from './pages/student/ProfilePage.jsx'
import RegisterPage from './pages/student/RegisterPage.jsx'
import PrerequisitesPage from './pages/student/PrerequisitesPage.jsx'
import SchedulePage from './pages/student/SchedulePage.jsx'
import ResultsPage from './pages/student/ResultsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<Navigate to="/student/profile" replace />} />

      <Route path="/student" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/student/profile" replace />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="prerequisites" element={<PrerequisitesPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="results" element={<ResultsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
