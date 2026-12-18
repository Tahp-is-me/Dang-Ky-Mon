import { useCallback, useEffect, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import { getApiErrorMessage } from '../../api/adminClient'
import { studentsService } from '../../services/students.service'
import { coursesService } from '../../services/courses.service'
import { lecturersService } from '../../services/lecturers.service'
import { majorsService } from '../../services/majors.service'
import { semestersService } from '../../services/semesters.service'
import { sectionsService } from '../../services/sections.service'
import type { Section, Semester } from '../../types'

interface Counts {
  students: number
  courses: number
  hiddenCourses: number
  lecturers: number
  majors: number
}

// Nhãn tiếng Việt cho trạng thái lớp học phần của BE.
const SECTION_STATUS_LABEL: Record<string, string> = {
  open: 'Đang mở',
  closed: 'Đã đóng',
  cancelled: 'Đã huỷ',
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('vi-VN')
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [counts, setCounts] = useState<Counts | null>(null)

  const [semester, setSemester] = useState<Semester | null>(null)
  const [semesterNote, setSemesterNote] = useState<string | null>(null)

  const [sections, setSections] = useState<Section[]>([])
  const [sectionsLoading, setSectionsLoading] = useState(false)
  const [sectionsError, setSectionsError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // BE không có API thống kê nên đếm từ danh sách trả về.
      // Môn đã ẩn (is_public=0) không nằm trong GET /admin/courses, nên phải hỏi riêng.
      const [students, courses, hiddenCourses, lecturers, majors] = await Promise.all([
        studentsService.list(),
        coursesService.list(),
        coursesService.search({ isPublic: 0, page: 0, size: 1 }),
        lecturersService.list(),
        majorsService.list(),
      ])
      setCounts({
        students: students.length,
        courses: courses.length,
        hiddenCourses: hiddenCourses.totalElements,
        lecturers: lecturers.length,
        majors: majors.length,
      })
    } catch (err) {
      setCounts(null)
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }

    // Học kỳ đang hoạt động: BE có thể báo lỗi khi chưa có học kỳ nào active.
    setSemesterNote(null)
    setSections([])
    setSectionsError(null)
    try {
      const active = await semestersService.active()
      setSemester(active)

      setSectionsLoading(true)
      try {
        // Sĩ số lấy từ currentEnrollment của từng lớp, không tự tính lại.
        const list = await sectionsService.list({ semesterId: active.id })
        setSections(list)
      } catch (err) {
        setSectionsError(getApiErrorMessage(err))
      } finally {
        setSectionsLoading(false)
      }
    } catch (err) {
      setSemester(null)
      // BE trả lỗi 500 nhưng không kèm message khi chưa có học kỳ active,
      // nên báo rõ nghĩa thay vì câu "máy chủ gặp sự cố".
      const status = (err as { response?: { status?: number } })?.response?.status
      setSemesterNote(
        status === 500 || status === 404
          ? 'Chưa có học kỳ nào đang hoạt động. Vào mục Học kỳ để tạo và kích hoạt một học kỳ.'
          : getApiErrorMessage(err),
      )
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const totalEnrollment = sections.reduce((sum, item) => sum + (item.currentEnrollment ?? 0), 0)
  const totalCapacity = sections.reduce((sum, item) => sum + (item.maxCapacity ?? 0), 0)
  const openSections = sections.filter((item) => item.status === 'open').length

  const columns: Column<Section>[] = [
    { key: 'sectionCode', header: 'Mã lớp', width: '110px' },
    { key: 'courseName', header: 'Môn học', render: (row) => `${row.courseCode} - ${row.courseName}` },
    { key: 'lecturerName', header: 'Giảng viên' },
    {
      key: 'capacity',
      header: 'Đã đăng ký / Sĩ số',
      align: 'center',
      render: (row) => `${row.currentEnrollment} / ${row.maxCapacity}`,
    },
    { key: 'availableSlots', header: 'Còn chỗ', align: 'center', render: (row) => row.availableSlots },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'center',
      render: (row) => SECTION_STATUS_LABEL[row.status] ?? row.status,
    },
  ]

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Tổng quan</h1>
        </div>
        <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
          Tải lại
        </button>
      </div>

      {loading && <div className="state state-loading">Đang tải dữ liệu...</div>}

      {!loading && error && (
        <div className="state state-error">
          <p>{error}</p>
          <button type="button" className="btn btn-sm" onClick={() => void load()}>
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && counts && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">Sinh viên</span>
              <strong className="stat-value">{counts.students}</strong>
              <span className="stat-note">Tổng số sinh viên trong hệ thống</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Môn học</span>
              <strong className="stat-value">{counts.courses}</strong>
              <span className="stat-note">Đang hoạt động, ẩn: {counts.hiddenCourses}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Giảng viên</span>
              <strong className="stat-value">{counts.lecturers}</strong>
              <span className="stat-note">Tổng số giảng viên</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Ngành học</span>
              <strong className="stat-value">{counts.majors}</strong>
              <span className="stat-note">Tổng số ngành đào tạo</span>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Học kỳ đang hoạt động</h3>
            </div>

            {semesterNote && <div className="alert alert-warning">{semesterNote}</div>}

            {semester && (
              <div className="kv-grid">
                <div className="kv">
                  <span>Học kỳ</span>
                  <strong>{semester.semesterName}</strong>
                </div>
                <div className="kv">
                  <span>Thời gian học</span>
                  <strong>
                    {formatDate(semester.startDate)} - {formatDate(semester.endDate)}
                  </strong>
                </div>
                <div className="kv">
                  <span>Cổng đăng ký</span>
                  <strong>{semester.registrationOpen ? 'Đang mở' : 'Đang đóng'}</strong>
                </div>
                <div className="kv">
                  <span>Thời gian đăng ký</span>
                  <strong>
                    {formatDate(semester.registrationStart)} - {formatDate(semester.registrationEnd)}
                  </strong>
                </div>
                <div className="kv">
                  <span>Lớp học phần</span>
                  <strong>
                    {sections.length} lớp, {openSections} lớp đang mở
                  </strong>
                </div>
                <div className="kv">
                  <span>Tổng lượt đăng ký</span>
                  <strong>
                    {totalEnrollment} / {totalCapacity}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {semester && (
            <div className="panel">
              <div className="panel-head">
                <h3>Lớp học phần trong học kỳ</h3>
              </div>
              <DataTable
                columns={columns}
                rows={sections}
                rowKey={(row) => row.id}
                loading={sectionsLoading}
                error={sectionsError}
                emptyText="Học kỳ này chưa có lớp học phần"
                onRetry={() => void load()}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}
