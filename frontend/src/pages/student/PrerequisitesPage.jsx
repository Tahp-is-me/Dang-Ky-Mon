import { useEffect, useMemo, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import { getPrerequisites, getProfile } from '../../api/student.js'
import { courseTypeLabel, resultStatusLabel } from '../../utils/format.js'

const resultTone = (status) => {
  if (status === 'passed') return 'green'
  if (status === 'failed' || status === 'debt') return 'red'
  if (status === 'studying') return 'blue'
  return 'gray'
}

const resultText = (status) => {
  if (!status) return 'Chưa học'
  return resultStatusLabel[status] || status
}

/**
 * Xem mon hoc tien quyet cua nganh: moi mon kem cac mon phai dat truoc va
 * trang thai cua tung mon tien quyet (da dat / chua dat / chua hoc).
 */
export default function PrerequisitesPage() {
  const [courses, setCourses] = useState([])
  const [profile, setProfile] = useState(null)
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getPrerequisites(), getProfile()])
      .then(([items, profileData]) => {
        if (cancelled) return
        setCourses(items || [])
        setProfile(profileData)
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  const withPrereq = useMemo(
    () => courses.filter((course) => (course.prerequisites || []).length > 0),
    [courses]
  )
  // Mon khong co tien quyet cung tinh la du dieu kien hoc.
  const eligibleCount = courses.filter((course) => course.eligible).length

  if (loading) return <div className="card">Đang tải danh sách môn tiên quyết...</div>
  if (error) return <div className="alert error">{error}</div>

  const search = keyword.trim().toLowerCase()
  const filtered = search
    ? courses.filter((course) => [
      course.courseCode,
      course.courseName,
      ...(course.prerequisites || []).flatMap((item) => [
        item.prerequisiteCourseCode,
        item.prerequisiteCourseName
      ])
    ].some((value) => value?.toLowerCase().includes(search)))
    : courses

  return (
    <div className="stack">
      <div className="register-head card">
        <div>
          <h2>Môn học tiên quyết</h2>
          <p className="muted">
            Chương trình đào tạo ngành {profile?.majorName || '—'}
            {profile?.majorCode ? ` (${profile.majorCode})` : ''}
          </p>
        </div>
        <div className="register-summary">
          <div><strong>{courses.length}</strong><span>môn trong ngành</span></div>
          <div><strong>{withPrereq.length}</strong><span>môn có tiên quyết</span></div>
          <div><strong>{eligibleCount}</strong><span>đủ điều kiện học</span></div>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Danh sách môn học và môn tiên quyết</h2>
          <input
            className="search"
            placeholder="Tìm mã môn, tên môn..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <p className="empty">Không có môn học phù hợp.</p>
        ) : (
          <div className="section-list">
            {filtered.map((course) => {
              const prerequisites = course.prerequisites || []
              return (
                <article className="section-card" key={course.courseId}>
                  <div className="section-line">
                    <strong>{course.courseCode}</strong>
                    <span className="badge gray">{course.credits} TC</span>
                    <span className="badge blue">
                      {courseTypeLabel[course.courseType] || course.courseType}
                    </span>
                    {course.resultStatus && (
                      <span className={`badge ${resultTone(course.resultStatus)}`}>
                        {resultText(course.resultStatus)}
                      </span>
                    )}
                    {prerequisites.length > 0 && (
                      <span className={`badge ${course.eligible ? 'green' : 'amber'}`}>
                        {course.eligible ? 'Đủ điều kiện' : 'Chưa đủ điều kiện'}
                      </span>
                    )}
                  </div>
                  <h3>{course.courseName}</h3>
                  {prerequisites.length === 0 ? (
                    <p className="muted prereq-none">Không có môn tiên quyết.</p>
                  ) : (
                    <>
                      <p className="hint">Cần đạt trước:</p>
                      <ul className="prereq-list">
                        {prerequisites.map((item) => (
                          <li key={item.id}>
                            <div>
                              <strong>{item.prerequisiteCourseCode}</strong> - {item.prerequisiteCourseName}
                              <span className="muted"> · {item.prerequisiteCredits} TC</span>
                            </div>
                            <span className={`badge ${resultTone(item.resultStatus)}`}>
                              {resultText(item.resultStatus)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
