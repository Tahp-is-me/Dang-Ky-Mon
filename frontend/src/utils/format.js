export const academicStatusLabel = {
  studying: 'Đang học',
  reserved: 'Bảo lưu',
  graduated: 'Tốt nghiệp',
  dropped: 'Thôi học'
}

const ACADEMIC_STATUS_TONE = {
  studying: 'green',
  reserved: 'amber',
  graduated: 'blue',
  dropped: 'red'
}

/** Trang thai tai khoan/hoc tap lay theo academic_status cua sinh vien. */
export function academicStatusInfo(status) {
  const key = String(status || '').trim().toLowerCase()
  if (academicStatusLabel[key]) {
    return { label: academicStatusLabel[key], tone: ACADEMIC_STATUS_TONE[key] }
  }
  return { label: 'Chưa cập nhật', tone: 'gray' }
}

export const courseTypeLabel = {
  mandatory: 'Bắt buộc',
  elective: 'Tự chọn'
}

export const resultStatusLabel = {
  passed: 'Đạt',
  failed: 'Không đạt',
  studying: 'Đang học',
  debt: 'Nợ môn'
}

export const enrollmentStatusLabel = {
  registered: 'Đã đăng ký',
  cancelled: 'Đã hủy',
  completed: 'Hoàn thành'
}

export const sectionStatusLabel = {
  open: 'Mở đăng ký',
  closed: 'Đã đóng',
  cancelled: 'Đã hủy'
}

export const dayLabel = (day) => (day === 8 ? 'Chủ nhật' : `Thứ ${day}`)
export const periodLabel = (startPeriod, endPeriod) => `Tiết ${startPeriod}-${endPeriod}`
export const weekLabel = (startWeek, endWeek) => `Tuần ${startWeek}-${endWeek}`

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Hoc ky chi mo dang ky khi isActive = 1 va thoi gian hien tai nam trong khung dang ky. */
export function isRegistrationOpen(semester) {
  if (!semester) return false
  if (semester.registrationOpen === true) return true
  if (semester.registrationStart && semester.registrationEnd) {
    const now = new Date()
    return now >= new Date(semester.registrationStart) && now <= new Date(semester.registrationEnd)
  }
  return false
}

/** Tinh GPA he 10 theo so tin chi cua cac mon da co diem. */
export function calcGpa(results) {
  const scored = (results || []).filter((item) => item.totalScore != null)
  const credits = scored.reduce((sum, item) => sum + (item.credits || 0), 0)
  if (credits === 0) return null
  const total = scored.reduce((sum, item) => sum + Number(item.totalScore) * (item.credits || 0), 0)
  return Math.round((total / credits) * 100) / 100
}

/** Hai buoi hoc trung nhau khi cung thu, giao tiet va giao tuan. */
export function overlaps(a, b) {
  return a.dayOfWeek === b.dayOfWeek
    && a.startPeriod <= b.endPeriod
    && b.startPeriod <= a.endPeriod
    && a.startWeek <= b.endWeek
    && b.startWeek <= a.endWeek
}
