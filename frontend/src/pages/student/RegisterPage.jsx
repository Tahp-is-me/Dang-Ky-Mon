import { useEffect, useMemo, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import {
  cancelEnrollment,
  getActiveSemester,
  getCoursePrerequisites,
  getEnrollments,
  getMajorByCode,
  getMajorCourses,
  getProfile,
  getResults,
  getSectionSchedules,
  getSections,
  registerSection
} from '../../api/student.js'
import {
  dayLabel,
  enrollmentStatusLabel,
  isRegistrationOpen,
  overlaps,
  periodLabel,
  sectionStatusLabel,
  weekLabel
} from '../../utils/format.js'

/**
 * Backend tra danh sach lop, lich tung lop, mon thuoc nganh, mon tien quyet va ket qua.
 * FE ghep cac du lieu nay de kiem tra dieu kien truoc khi goi API dang ky.
 */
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
      const [profile, activeSemester, resultData, myEnrollments] = await Promise.all([
        getProfile(),
        getActiveSemester(),
        getResults(),
        getEnrollments()
      ])
      const sectionsRaw = activeSemester ? await getSections(activeSemester.id) : []
      const major = profile.majorCode ? await getMajorByCode(profile.majorCode) : null
      const majorCourses = major ? await getMajorCourses(major.id) : []
      const majorCourseIds = new Set(majorCourses.map((item) => item.course.id))

      const passedCourseIds = new Set(
        (resultData?.results || [])
          .filter((item) => item.status === 'passed')
          .map((item) => item.courseId)
      )
      const courseIds = [...new Set(sectionsRaw.map((section) => section.courseId))]
      const prereqEntries = await Promise.all(
        courseIds.map(async (courseId) => {
          const list = await getCoursePrerequisites(courseId)
          const missing = (list || [])
            .filter((item) => !passedCourseIds.has(item.prerequisiteCourseId))
            .map((item) => item.prerequisiteCourseCode)
          return [courseId, missing]
        })
      )
      const missingByCourse = new Map(prereqEntries)

      const sectionIds = [...new Set([
        ...sectionsRaw.map((section) => section.id),
        ...(myEnrollments || []).map((item) => item.sectionId)
      ])]
      const scheduleEntries = await Promise.all(
        sectionIds.map(async (sectionId) => [
          sectionId,
          await getSectionSchedules(sectionId)
        ])
      )
      const schedulesBySection = new Map(scheduleEntries)

      const enrolledCourseIds = new Set((myEnrollments || []).map((item) => item.courseId))
      const coursesData = sectionsRaw
        .filter((section) => section.isPublic === 1)
        .map((section) => ({
          ...section,
          schedules: schedulesBySection.get(section.id) || [],
          majorCourse: majorCourseIds.has(section.courseId),
          missingPrerequisites: missingByCourse.get(section.courseId) || [],
          enrolled: enrolledCourseIds.has(section.courseId)
        }))
      const enrollmentsData = (myEnrollments || []).map((item) => ({
        ...item,
        schedules: schedulesBySection.get(item.sectionId) || []
      }))

      setSemester(activeSemester)
      setCourses(coursesData)
      setEnrollments(enrollmentsData)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Lich cua cac lop sinh vien da dang ky that su (chi tinh lop dang registered).
  const registeredSchedules = useMemo(
    () => enrollments
      .filter((item) => item.status === 'registered')
      .flatMap((item) => (item.schedules || []).map((schedule) => ({
        ...schedule,
        sectionCode: item.sectionCode
      }))),
    [enrollments]
  )

  const registrationOpen = isRegistrationOpen(semester)
  // Backend tra course.enrolled theo mon (da dang ky mon chua), con o day can biet
  // dung lop nao sinh vien da chon de hien thi dung tren tung the lop.
  const enrolledSectionIds = useMemo(
    () => new Set(enrollments.map((item) => item.sectionId)),
    [enrollments]
  )

  /** Kiem tra tat ca rang buoc o Frontend truoc khi goi Backend. */
  const blockedReason = (course) => {
    if (!semester) return 'Chưa có học kỳ nào được kích hoạt.'
    if (!registrationOpen) return 'Học kỳ hiện tại chưa mở cổng đăng ký tín chỉ.'
    if (course.status !== 'open') {
      return `Lớp ${course.sectionCode} đang ở trạng thái "${sectionStatusLabel[course.status] || course.status}", không thể đăng ký.`
    }
    if (course.majorCourse === false) {
      return `Môn ${course.courseName} không thuộc chương trình đào tạo của ngành bạn.`
    }
    if ((course.missingPrerequisites || []).length > 0) {
      return `Bạn chưa đạt môn tiên quyết: ${course.missingPrerequisites.join(', ')}.`
    }
    if (course.enrolled) {
      return `Bạn đã đăng ký môn ${course.courseName} trong học kỳ này.`
    }
    if ((course.currentEnrollment ?? 0) >= (course.maxCapacity ?? 0)) {
      return `Lớp ${course.sectionCode} đã đủ sĩ số.`
    }
    const conflict = (course.schedules || [])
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
      {!semester && (
        <div className="alert error">
          Chưa có học kỳ nào được kích hoạt. Vui lòng chờ quản trị viên kích hoạt học kỳ để đăng ký môn.
        </div>
      )}
      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <div className="register-head card">
        <div>
          <h2>Đăng ký môn học</h2>
          <p className="muted">
            {semester ? semester.semesterName : 'Chưa có học kỳ hiện hành'}
            {semester ? (
              <span className={`badge ml-8 ${registrationOpen ? 'green' : 'red'}`}>
                {registrationOpen ? 'Cổng đăng ký đang mở' : 'Cổng đăng ký đang đóng'}
              </span>
            ) : (
              <span className="badge ml-8 amber">Chưa kích hoạt học kỳ</span>
            )}
          </p>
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
              {semester ? 'Không có lớp học phần phù hợp.' : 'Chưa có học kỳ nào được kích hoạt nên chưa có lớp để đăng ký.'}
            </p>
          ) : (
            <div className="section-list">
              {filtered.map((course) => {
                const enrolled = enrolledSectionIds.has(course.id)
                const courseEnrolled = course.enrolled === true
                const full = (course.currentEnrollment ?? 0) >= (course.maxCapacity ?? 0)
                const missing = course.missingPrerequisites || []
                return (
                  <article className="section-card" key={course.id}>
                    <div className="section-top">
                      <div>
                        <div className="section-line">
                          <strong>{course.courseCode}</strong>
                          <span className="badge gray">{course.credits} TC</span>
                          {enrolled && <span className="badge green">Đã đăng ký</span>}
                          {!enrolled && courseEnrolled && <span className="badge gray">Đã chọn lớp khác</span>}
                          {course.majorCourse === false && <span className="badge red">Ngoài ngành</span>}
                          {!enrolled && missing.length > 0 && <span className="badge amber">Thiếu tiên quyết</span>}
                          {!enrolled && full && <span className="badge red">Hết chỗ</span>}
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
                          disabled={pendingId === course.id || courseEnrolled || !registrationOpen}
                          title={enrolled
                            ? 'Bạn đã đăng ký môn này'
                            : courseEnrolled
                              ? 'Bạn đã đăng ký một lớp khác của môn này'
                              : ''}
                        >
                          {pendingId === course.id
                            ? 'Đang xử lý...'
                            : enrolled
                              ? 'Đã chọn'
                              : courseEnrolled
                                ? 'Đã đăng ký'
                                : 'Đăng ký'}
                        </button>
                      </div>
                    </div>
                    <div className="schedule-chips">
                      {(course.schedules || []).length === 0
                        ? <span className="muted">Chưa xếp lịch</span>
                        : course.schedules.map((item) => (
                          <span className="chip" key={item.id}>
                            {dayLabel(item.dayOfWeek)} · {periodLabel(item.startPeriod, item.endPeriod)} ·{' '}
                            {item.roomCode} · {weekLabel(item.startWeek, item.endWeek)}
                          </span>
                        ))}
                    </div>
                    {!enrolled && missing.length > 0 && (
                      <p className="hint text-danger">
                        Cần đạt trước: {missing.join(', ')}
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
                    disabled={!registrationOpen || item.status !== 'registered'}
                    title={item.status !== 'registered'
                      ? 'Lớp đã hoàn thành, không thể hủy'
                      : registrationOpen ? '' : 'Học kỳ đã đóng cổng đăng ký'}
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
