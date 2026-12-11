import client from './client.js'

/**
 * Danh sach API backend ma phan sinh vien dang dung.
 * Moi ham tra ve du lieu JSON (khong tra ve response cua axios).
 * Khi backend doi duong dan, chi sua file nay.
 */

// Tai khoan
export const login = (username, password) =>
  client.post('/auth/login', { username, password }).then((r) => r.data)
export const me = () => client.get('/auth/me').then((r) => r.data)
export const updateProfile = (body) => client.put('/auth/profile', body)
export const changePassword = (body) => client.put('/auth/change-password', body)

// Ho so, dang ky, ket qua cua sinh vien
export const getProfile = () => client.get('/student/profile').then((r) => r.data)
export const getEnrollments = () => client.get('/student/enrollments').then((r) => r.data)
export const registerSection = (sectionId) =>
  client.post('/student/enrollments', { sectionId }).then((r) => r.data)
export const cancelEnrollment = (enrollmentId) =>
  client.delete(`/student/enrollments/${enrollmentId}`).then((r) => r.data)
export const getResults = () => client.get('/student/results').then((r) => r.data)

// Du lieu danh muc (backend cho sinh vien doc)
export const getActiveSemester = () => client.get('/admin/semesters/active').then((r) => r.data)
export const getSections = (semesterId) =>
  client.get('/admin/sections', { params: { semesterId } }).then((r) => r.data)
export const getMajorByCode = (majorCode) =>
  client.get(`/admin/majors/code/${encodeURIComponent(majorCode)}`).then((r) => r.data)
export const getMajorCourses = (majorId) =>
  client.get(`/admin/major-courses/major/${majorId}`).then((r) => r.data)
export const getPrerequisites = (courseId) =>
  client.get(`/courses/${courseId}/prerequisites`).then((r) => r.data)
export const getSectionSchedules = (sectionId) =>
  client.get(`/sections/${sectionId}/schedules`).then((r) => r.data)
