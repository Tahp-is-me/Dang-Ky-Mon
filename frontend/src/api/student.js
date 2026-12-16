import client from './client.js'

/**
 * Danh sach API backend ma phan sinh vien dang dung (backend Spring Boot cua nhom).
 * Moi ham tra ve du lieu JSON (khong tra ve response cua axios).
 * Khi backend doi duong dan, chi sua file nay.
 */

// Tai khoan
export const login = (username, password) =>
  client.post('/auth/login', { username, password }).then((r) => r.data)
export const me = () => client.get('/auth/me').then((r) => r.data)
export const updateProfile = (userId, body) =>
  client.put(`/auth/profile/${userId}`, body).then((r) => r.data)
export const changePassword = (userId, body) => client.put(`/auth/change-password/${userId}`, body)

// Ho so, dang ky, lich hoc, ket qua cua sinh vien
export const getProfile = () => client.get('/student/profile').then((r) => r.data)
export const getSections = (semesterId) =>
  client.get('/student/sections', { params: semesterId ? { semesterId } : {} }).then((r) => r.data)
export const getEnrollments = () => client.get('/student/enrollments').then((r) => r.data)
export const registerSection = (sectionId) =>
  client.post('/student/enrollments', { sectionId }).then((r) => r.data)
export const cancelEnrollment = (enrollmentId) => client.delete(`/student/enrollments/${enrollmentId}`).then((r) => r.data)
export const getSchedule = () => client.get('/student/schedule').then((r) => r.data)
export const getResults = () => client.get('/student/results').then((r) => r.data)
export const getPrerequisites = () => client.get('/student/prerequisites').then((r) => r.data)
