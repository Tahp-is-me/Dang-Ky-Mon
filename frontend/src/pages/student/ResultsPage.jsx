import { useEffect, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import { getResults } from '../../api/student.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { calcGpa, formatDateTime, resultStatusLabel } from '../../utils/format.js'

const statusClass = (status) => {
  if (status === 'passed') return 'green'
  if (status === 'failed' || status === 'debt') return 'red'
  return 'blue'
}

export default function ResultsPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getResults()
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Đang tải kết quả học tập...</div>
  if (error) return <div className="alert error">{error}</div>
  if (!data) return null

  // Backend tra { results, passedCredits, debtCount, debtCourses }.
  const results = data.results || []
  const debtCourses = data.debtCourses || []
  const studiedCredits = results.reduce((sum, item) => sum + (item.credits || 0), 0)
  const earnedCredits = data.passedCredits
    ?? results
      .filter((item) => item.status === 'passed')
      .reduce((sum, item) => sum + (item.credits || 0), 0)
  const debtCount = data.debtCount ?? debtCourses.length

  return (
    <div className="stack">
      <div className="stats-grid four">
        <div className="stat card">
          <span>GPA hệ 10</span>
          <strong>{calcGpa(results) ?? '—'}</strong>
          <small>theo tín chỉ đã có điểm</small>
        </div>
        <div className="stat card">
          <span>Tín chỉ đã đạt</span>
          <strong>{earnedCredits}</strong>
        </div>
        <div className="stat card">
          <span>Tín chỉ đã học</span>
          <strong>{studiedCredits}</strong>
        </div>
        <div className="stat card danger">
          <span>Số môn nợ</span>
          <strong>{debtCount}</strong>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>Bảng điểm</h2>
            <p className="muted">{user?.fullName} · {user?.username}</p>
          </div>
          <span className="badge blue">{results.length} môn</span>
        </div>

        {results.length === 0 ? (
          <p className="empty">Chưa có kết quả học tập.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã môn</th>
                  <th>Tên môn</th>
                  <th>TC</th>
                  <th>Điểm tổng kết</th>
                  <th>Trạng thái</th>
                  <th>Cập nhật</th>
                </tr>
              </thead>
              <tbody>
                {results.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.courseCode}</strong></td>
                    <td>{item.courseName}</td>
                    <td>{item.credits}</td>
                    <td>{item.totalScore == null ? '—' : Number(item.totalScore).toFixed(2)}</td>
                    <td>
                      <span className={`badge ${statusClass(item.status)}`}>
                        {resultStatusLabel[item.status] || item.status}
                      </span>
                    </td>
                    <td className="muted">{formatDateTime(item.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {debtCourses.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Môn còn nợ</h2>
            <span className="badge red">{debtCourses.length} môn</span>
          </div>
          <ul className="debt-list">
            {debtCourses.map((item) => (
              <li key={item.courseId}>
                <strong>{item.courseCode}</strong> - {item.courseName}
                <span>{item.credits} TC</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
