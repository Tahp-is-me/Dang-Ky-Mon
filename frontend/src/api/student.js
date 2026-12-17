import client from './client.js'

/**
 * Danh sach API backend Spring Boot cua nhom ma phan sinh vien dang dung.
 * Moi ham tra ve du lieu JSON (khong tra ve response cua axios).
 * Khi backend doi duong dan, chi sua file nay.
 */

// Tai khoan
export const login = (username, password) =>
  client.post('/auth/login', { username, password }).then((r) => r.data)
export const me = () => client.get('/auth/me').then((r) => r.data)
export const updateProfile = (body) =>
  client.put('/auth/profile', body).then((r) => r.data)
export const changePassword = (body) =>
  client.put('/auth/change-password', body).then((r) => r.data)

// Ho so, dang ky, ket qua cua sinh vien
export const getProfile = () => client.get('/student/profile').then((r) => r.data)
export const getEnrollments = () => client.get('/student/enrollments').then((r) => r.data)
export const registerSection = (sectionId) =>
  client.post('/student/enrollments', { sectionId }).then((r) => r.data)
export const cancelEnrollment = (enrollmentId) =>
  client.delete(`/student/enrollments/${enrollmentId}`).then((r) => r.data)
export const getResults = () => client.get('/student/results').then((r) => r.data)

// Hoc ky hien hanh: lay danh sach hoc ky va chon hoc ky co is_active = 1.
export const getActiveSemester = async () => {
  const semesters = await client.get('/admin/semesters').then((r) => r.data)
  return (semesters || []).find((item) => Number(item.isActive) === 1) || null
}

// Lop hoc phan cua hoc ky (backend tra trang { content: [...] }).
export const getSections = async (semesterId) => {
  const data = await client
    .get('/sections', { params: { semesterId, page: 0, size: 100 } })
    .then((r) => r.data)
  return data?.content || []
}

export const getSectionSchedules = (sectionId) =>
  client.get(`/sections/${sectionId}/schedules`).then((r) => r.data)

// Nganh, mon thuoc nganh va mon tien quyet.
export const getMajorByCode = (majorCode) =>
  client.get(`/admin/majors/code/${encodeURIComponent(majorCode)}`).then((r) => r.data)
export const getMajorCourses = (majorId) =>
  client.get(`/admin/major-courses/major/${majorId}`).then((r) => r.data)
export const getCoursePrerequisites = (courseId) =>
  client.get(`/courses/${courseId}/prerequisites`).then((r) => r.data)

/**
 * Danh sach mon cua nganh sinh vien kem mon tien quyet va trang thai tung mon.
 * Backend tra san qua API /api/student/prerequisites.
 */
export const getPrerequisites = () =>
  client.get('/student/prerequisites').then((r) => r.data)
