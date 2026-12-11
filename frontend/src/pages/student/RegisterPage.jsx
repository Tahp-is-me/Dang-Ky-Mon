import { useEffect, useMemo, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import {
  cancelEnrollment,
  getActiveSemester,
  getEnrollments,
  getMajorByCode,
  getMajorCourses,
  getPrerequisites,
  getProfile,
  getResults,
  getSectionSchedules,
  getSections,
  registerSection
} from '../../api/student.js'
import {
  dayLabel,
  enrollmentStatusLabel,
  formatDateTime,
  isRegistrationOpen,
  overlaps,
  periodLabel,
  sectionStatusLabel,
  weekLabel
} from '../../utils/format.js'

/** Danh sach mon cua nganh, tra ve null neu khong doc duoc (de backend kiem tra). */
async function getMajorCourseIds(majorCode) {
  if (!majorCode) return null
  try {
    const major = await getMajorByCode(majorCode)
    const rows = await getMajorCourses(major.id)
    return new Set(rows.map((row) => row.course?.id).filter(Boolean))
  } catch {
    return null
  }
}

/**
 * Gop du lieu cho tung lop hoc phan: lich hoc, mon tien quyet con thieu,
 * va lop co thuoc nganh cua sinh vien hay khong.
 */
async function loadCourses(semester, majorCode, passedCourseIds) {
  if (!semester) return []
  const sections = (await getSections(semester.id)).filter((section) => section.isPublic === 1)
  const courseIds = [...new Set(sections.map((section) => section.courseId))]

  const [scheduleLists, prerequisiteLists, majorCourseIds] = await Promise.all([
    Promise.all(sections.map((section) => getSectionSchedules(section.id).catch(() => []))),
    Promise.all(courseIds.map((courseId) => getPrerequisites(courseId).catch(() => []))),
    getMajorCourseIds(majorCode)
  ])

  const schedules = new Map(sections.map((section, index) => [section.id, scheduleLists[index]]))
  const prerequisites = new Map(courseIds.map((courseId, index) => [courseId, prerequisiteLists[index]]))

  return sections.map((section) => ({
    ...section,
    schedules: schedules.get(section.id) || [],
    inMajor: majorCourseIds ? majorCourseIds.has(section.courseId) : null,
    missingPrerequisites: (prerequisites.get(section.courseId) || [])
      .filter((item) => !passedCourseIds.has(item.prerequisiteCourseId))
  }))
}

export default function RegisterPage() {
  const [courses, setCourses] = useState([])
  const [semester, setSemester] = useState(null)
  const [enrollments, setEnrollments] = useState([])
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pendingId, setPendingId] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [profile, myEnrollments, results] = await Promise.all([
        getProfile(),
        getEnrollments(),
        getResults()
      ])
      const passedCourseIds = new Set(
        (results.results || []).filter((item) => item.status === 'passed').map((item) => item.courseId)
      )
      const activeSemester = await getActiveSemester().catch(() => null)
      setEnrollments(myEnrollments || [])
      setSemester(activeSemester)
      setCourses(await loadCourses(activeSemester, profile.majorCode, passedCourseIds))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((item) => item.courseId)),
    [enrollments]
  )

  // Lich cua cac lop da dang ky, dung de kiem tra trung lich.
  const registeredSchedules = useMemo(
    () => courses
      .filter((course) => enrolledCourseIds.has(course.courseId))
      .flatMap((course) => course.schedules.map((schedule) => ({
        ...schedule,
        sectionCode: course.sectionCode
      }))),
    [courses, enrolledCourseIds]
  )

  const registrationOpen = isRegistrationOpen(semester)

  /** Kiem tra tat ca rang buoc o Frontend truoc khi goi Backend. */
  const blockedReason = (course) => {
    if (!semester) return 'Chưa có học kỳ nào được kích hoạt.'
    if (!registrationOpen) return 'Học kỳ hiện tại chưa mở hoặc đã đóng cổng đăng ký tín chỉ.'
    if (course.status !== 'open') {
      return `Lớp ${course.sectionCode} đang ở trạng thái "${sectionStatusLabel[course.status] || course.status}", không thể đăng ký.`
    }
    if (course.inMajor === false) {
      return `Môn ${course.courseName} không thuộc chương trình đào tạo của ngành bạn.`
    }
    if (course.missingPrerequisites.length > 0) {
      return `Bạn chưa đạt môn tiên quyết: ${course.missingPrerequisites.map((item) => item.prerequisiteCourseCode).join(', ')}.`
    }
    if (enrolledCourseIds.has(course.courseId)) {
      return `Bạn đã đăng ký môn ${course.courseName} trong học kỳ này.`
    }
    if ((course.currentEnrollment ?? 0) >= (course.maxCapacity ?? 0)) {
      return `Lớp ${course.sectionCode} đã đủ sĩ số.`
    }
    const conflict = course.schedules
      .flatMap((schedule) => registeredSchedules.filter((item) => overlaps(schedule, item)))[0]
    if (conflict) {
      return `Lịch học trùng với lớp ${conflict.sectionCode} vào ${dayLabel(conflict.dayOfWeek)}, ${periodLabel(conflict.startPeriod, conflict.endPeriod)}.`
    }
    return null
  }

  const register = async (course) => {
    setError('')
    setNotice('')
    const reason = blockedReason(course)
    if (reason) {
      setError(reason)
      return
    }
    setPendingId(course.id)
    try {
      await registerSection(course.id)
      setNotice(`Đăng ký thành công lớp ${course.sectionCode}.`)
      await load()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setPendingId(null)
    }
  }

  const cancel = async (enrollment) => {
    if (!window.confirm(`Hủy đăng ký môn ${enrollment.courseName}?`)) return
    setError('')
    setNotice('')
    try {
      await cancelEnrollment(enrollment.id)
      setNotice(`Đã hủy đăng ký môn ${enrollment.courseName}.`)
      await load()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) return <div className="card">Đang tải danh sách lớp học phần...</div>

  const totalCredits = enrollments.reduce((sum, item) => sum + (item.credits || 0), 0)
  const search = keyword.trim().toLowerCase()
  const filtered = search
    ? courses.filter((course) => [course.courseCode, course.courseName, course.sectionCode, course.lecturerName]
      .some((value) => value?.toLowerCase().includes(search)))
    : courses

  return (
    <div className="stack">
      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <div className="register-head card">
        <div>
          <h2>Đăng ký môn học</h2>
          <p className="muted">
            {semester ? semester.semesterName : 'Chưa có học kỳ hiện hành'}
            {semester && (
              <span className={`badge ml-8 ${registrationOpen ? 'green' : 'red'}`}>
                {registrationOpen ? 'Cổng đăng ký đang mở' : 'Cổng đăng ký đang đóng'}
              </span>
            )}
          </p>
          {semester?.registrationStart && (
            <p className="hint">
              Thời gian đăng ký: {formatDateTime(semester.registrationStart)}
              {' → '}
              {formatDateTime(semester.registrationEnd)}
            </p>
          )}
        </div>
        <div className="register-summary">
          <div><strong>{enrollments.length}</strong><span>lớp đã chọn</span></div>
          <div><strong>{totalCredits}</strong><span>tín chỉ</span></div>
        </div>
      </div>

      <div className="register-layout">
        <section className="card">
          <div className="card-head">
            <h2>Lớp học phần đang mở</h2>
            <input
              className="search"
              placeholder="Tìm mã môn, tên môn, lớp, giảng viên..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          {filtered.length === 0 ? (
            <p className="empty">
              {semester ? 'Không có lớp học phần phù hợp.' : 'Chưa có học kỳ hiện hành nên chưa có lớp để đăng ký.'}
            </p>
          ) : (
            <div className="section-list">
              {filtered.map((course) => {
                const enrolled = enrolledCourseIds.has(course.courseId)
                const full = (course.currentEnrollment ?? 0) >= (course.maxCapacity ?? 0)
                return (
                  <article className="section-card" key={course.id}>
                    <div className="section-top">
                      <div>
                        <div className="section-line">
                          <strong>{course.courseCode}</strong>
                          <span className="badge gray">{course.credits} TC</span>
                          {enrolled && <span className="badge green">Đã đăng ký</span>}
                          {course.inMajor === false && <span className="badge red">Ngoài ngành</span>}
                          {course.missingPrerequisites.length > 0 && <span className="badge amber">Thiếu tiên quyết</span>}
                          {full && <span className="badge red">Hết chỗ</span>}
                          {course.status !== 'open' && (
                            <span className="badge gray">
                              {sectionStatusLabel[course.status] || course.status}
                            </span>
                          )}
                        </div>
                        <h3>{course.courseName}</h3>
                        <p className="muted">Lớp {course.sectionCode} · GV {course.lecturerName}</p>
                      </div>
                      <div className="section-action">
                        <div className="slots">
                          <span>{course.currentEnrollment}/{course.maxCapacity}</span>
                          <div className="bar">
                            <i style={{
                              width: `${Math.min(100, ((course.currentEnrollment || 0) / Math.max(1, course.maxCapacity)) * 100)}%`
                            }} />
                          </div>
                        </div>
                        <button
                          className="btn primary"
                          onClick={() => register(course)}
                          disabled={pendingId === course.id || enrolled || !registrationOpen}
                          title={enrolled ? 'Bạn đã đăng ký môn này' : ''}
                        >
                          {pendingId === course.id ? 'Đang xử lý...' : enrolled ? 'Đã chọn' : 'Đăng ký'}
                        </button>
                      </div>
                    </div>
                    <div className="schedule-chips">
                      {course.schedules.length === 0
                        ? <span className="muted">Chưa xếp lịch</span>
                        : course.schedules.map((item) => (
                          <span className="chip" key={item.id}>
                            {dayLabel(item.dayOfWeek)} · {periodLabel(item.startPeriod, item.endPeriod)} ·{' '}
                            {item.roomCode} · {weekLabel(item.startWeek, item.endWeek)}
                          </span>
                        ))}
                    </div>
                    {course.missingPrerequisites.length > 0 && (
                      <p className="hint text-danger">
                        Cần đạt trước: {course.missingPrerequisites.map((item) => `${item.prerequisiteCourseCode} - ${item.prerequisiteCourseName}`).join(', ')}
                      </p>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <aside className="card">
          <div className="card-head">
            <h2>Môn đã đăng ký</h2>
            <span className="badge blue">{totalCredits} TC</span>
          </div>
          {enrollments.length === 0 ? (
            <p className="empty">Bạn chưa đăng ký môn nào.</p>
          ) : (
            <ul className="enrolled-list">
              {enrollments.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.courseCode}</strong>
                    <p>{item.courseName}</p>
                    <span className="muted">
                      Lớp {item.sectionCode} · {item.credits} TC ·{' '}
                      {enrollmentStatusLabel[item.status] || item.status}
                    </span>
                  </div>
                  <button
                    className="btn danger sm"
                    onClick={() => cancel(item)}
                    disabled={!registrationOpen}
                    title={registrationOpen ? '' : 'Học kỳ đã đóng cổng đăng ký'}
                  >
                    Hủy
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  )
}
