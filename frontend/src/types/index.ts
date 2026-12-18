// Kiểu dữ liệu dùng chung cho phần quản trị.
// Tên field lấy đúng theo JSON backend Spring Boot trả về.

export type Role = 'admin' | 'student'
export type UserStatus = 'active' | 'locked'
export type SectionStatus = 'open' | 'closed' | 'cancelled'
export type CourseType = 'mandatory' | 'elective'
export type ResultStatus = 'passed' | 'failed' | 'studying' | 'debt'

export interface JwtResponse {
  token: string
  type: string
  id: number
  username: string
  role: Role
}

// GET /api/auth/me trả nguyên entity User (có cả password nên không hiển thị)
export interface CurrentUser {
  id: number
  username: string
  fullName: string
  email?: string | null
  phone?: string | null
  role: Role
  status: UserStatus
  isPublic?: number
  lastLogin?: string | null
  createdAt?: string | null
}

export interface UserAccount {
  id: number
  username: string
  fullName: string
  email?: string | null
  phone?: string | null
  role: Role
  status: UserStatus
  isPublic?: number
  lastLogin?: string | null
  createdAt?: string | null
}

export interface Student {
  id: number
  studentCode: string
  fullName: string
  email?: string | null
  phone?: string | null
  majorName?: string | null
  majorCode?: string | null
  academicStatus?: string | null
  userStatus?: string | null
  isPublic?: number
}

export interface CreateStudentPayload {
  studentCode: string
  fullName: string
  email: string
  phone: string
  majorId: number
}

export interface Major {
  id: number
  majorCode: string
  majorName: string
  description?: string | null
  isPublic?: number
}

export interface Course {
  id: number
  courseCode: string
  courseName: string
  credits: number
  description?: string | null
  isPublic?: number
}

export interface Lecturer {
  id: number
  lecturerCode: string
  fullName: string
  email: string
  department: string
  isPublic?: number
}

export interface Room {
  id: number
  roomCode: string
  roomName: string
  building: string
  capacity: number
  isPublic?: number
}

export interface Semester {
  id: number
  semesterCode: string
  semesterName: string
  startDate: string
  endDate: string
  registrationStart?: string | null
  registrationEnd?: string | null
  isActive: number
  isPublic?: number
  // Backend tính động: isActive = 1 và now nằm trong [registrationStart, registrationEnd]
  registrationOpen?: boolean
}

export interface Section {
  id: number
  sectionCode: string
  courseId: number
  courseCode: string
  courseName: string
  credits: number
  semesterId: number
  semesterCode: string
  semesterName: string
  lecturerId: number
  lecturerCode: string
  lecturerName: string
  maxCapacity: number
  currentEnrollment: number
  availableSlots: number
  status: SectionStatus
  isPublic?: number
}

export interface Schedule {
  id: number
  sectionId: number
  sectionCode: string
  roomId: number
  roomCode: string
  roomName: string
  building: string
  lecturerId: number
  lecturerName: string
  dayOfWeek: number
  startPeriod: number
  endPeriod: number
  startWeek: number
  endWeek: number
  isPublic?: number
}

export interface MajorCourseRow {
  id: number
  major: Major
  course: Course
  courseType: CourseType
}

export interface Prerequisite {
  id: number
  courseId: number
  courseCode: string
  courseName: string
  prerequisiteCourseId: number
  prerequisiteCourseCode: string
  prerequisiteCourseName: string
  prerequisiteCredits: number
}

// Sinh viên trong một lớp học phần (để nhập điểm)
export interface SectionStudent {
  studentId: number
  studentCode: string
  fullName: string
  resultId?: number | null
  totalScore?: number | null
  resultStatus?: ResultStatus | null
}

export interface AcademicResultRow {
  id: number
  courseId: number
  courseCode: string
  courseName: string
  credits: number
  sectionId?: number | null
  totalScore?: number | null
  status: ResultStatus
  updatedAt?: string | null
}

export interface StudentReport {
  studentId: number
  results: AcademicResultRow[]
  passedCredits: number
  debtCourses: Array<Pick<Course, 'id' | 'courseCode' | 'courseName' | 'credits'> & { courseId?: number }>
  debtCount: number
}

export interface PageResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}
