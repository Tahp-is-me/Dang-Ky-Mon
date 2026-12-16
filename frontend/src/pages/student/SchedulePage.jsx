import { useEffect, useMemo, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import { getEnrollments, getProfile, getSchedule } from '../../api/student.js'
import { dayLabel, periodLabel, weekLabel } from '../../utils/format.js'

const DAYS = [2, 3, 4, 5, 6, 7, 8]
const PERIODS = Array.from({ length: 12 }, (_, index) => index + 1)

export default function SchedulePage() {
  const [events, setEvents] = useState([])
  const [profile, setProfile] = useState(null)
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([getSchedule(), getProfile(), getEnrollments()])
      .then(([items, profileData, myEnrollments]) => {
        if (cancelled) return
        setEvents(items || [])
        setProfile(profileData)
        setEnrollments(myEnrollments || [])
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  // Dem so lop tu cung API dang ky de khop voi trang Ho so va Dang ky.
  const sectionCount = enrollments.length

  const grid = useMemo(() => {
    const map = {}
    events.forEach((event) => {
      map[event.dayOfWeek] = map[event.dayOfWeek] || []
      map[event.dayOfWeek].push(event)
    })
    return map
  }, [events])

  if (loading) return <div className="card">Đang tải lịch học...</div>
  if (error) return <div className="alert error">{error}</div>

  // Lich hoc chi hien khi hoc ky da duoc kich hoat.
  if (!profile?.activeSemesterId) {
    return (
      <div className="stack">
        <div className="alert error">
          Chưa có học kỳ nào được kích hoạt. Vui lòng chờ quản trị viên kích hoạt học kỳ để xem lịch học.
        </div>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Thời khóa biểu</h2>
            <p className="muted">{sectionCount} lớp đã đăng ký · {events.length} buổi học</p>
          </div>
          <span className="badge blue">{profile.activeSemesterName}</span>
        </div>

        {events.length === 0 ? (
          <p className="empty">Bạn chưa có lịch học. Hãy đăng ký lớp học phần trước.</p>
        ) : (
          <div className="table-wrap">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th className="period-col">Tiết</th>
                  {DAYS.map((day) => <th key={day}>{dayLabel(day)}</th>)}
                </tr>
              </thead>
              <tbody>
                {PERIODS.map((period) => (
                  <tr key={period}>
                    <th className="period-col">{period}</th>
                    {DAYS.map((day) => {
                      const dayEvents = grid[day] || []
                      const starting = dayEvents.filter((item) => item.startPeriod === period)
                      if (starting.length > 0) {
                        return starting.map((item) => (
                          <td key={`${item.id}-${period}`} rowSpan={item.endPeriod - item.startPeriod + 1}>
                            <div className="class-block">
                              <strong>{item.courseCode}</strong>
                              <span>{item.courseName}</span>
                              <small>{item.sectionCode} · {item.roomCode}</small>
                              <small>
                                {periodLabel(item.startPeriod, item.endPeriod)} ·{' '}
                                {weekLabel(item.startWeek, item.endWeek)}
                              </small>
                            </div>
                          </td>
                        ))
                      }
                      const covered = dayEvents.some((item) => item.startPeriod < period && item.endPeriod >= period)
                      if (covered) return null
                      return <td key={day} className="empty-cell" />
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {events.length > 0 && (
        <section className="card">
          <div className="card-head"><h2>Danh sách buổi học</h2></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Môn học</th>
                  <th>Lớp</th>
                  <th>Thứ</th>
                  <th>Tiết</th>
                  <th>Phòng</th>
                  <th>Tuần</th>
                </tr>
              </thead>
              <tbody>
                {events.map((item) => (
                  <tr key={`${item.sectionId}-${item.id}`}>
                    <td><strong>{item.courseCode}</strong> - {item.courseName}</td>
                    <td>{item.sectionCode}</td>
                    <td>{dayLabel(item.dayOfWeek)}</td>
                    <td>{periodLabel(item.startPeriod, item.endPeriod)}</td>
                    <td>{item.roomCode} ({item.building})</td>
                    <td>{weekLabel(item.startWeek, item.endWeek)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
