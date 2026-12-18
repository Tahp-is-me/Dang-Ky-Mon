import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { resultsService } from '../../services/results.service'
import { sectionsService } from '../../services/sections.service'
import { studentsService } from '../../services/students.service'
import type { AcademicResultRow, ResultStatus, Section, SectionStudent, Student, StudentReport } from '../../types'
import { formatDateTime, scoreError } from '../../utils/validation'

// Nhãn trạng thái kết quả học tập.
const STATUS_LABEL: Record<ResultStatus, string> = {
  passed: 'Đạt',
  failed: 'Chưa đạt',
  studying: 'Đang học',
  debt: 'Nợ môn',
}

function StatusBadge({ status }: { status: ResultStatus }) {
  const className = status === 'passed' ? 'badge badge-ok' : status === 'failed' ? 'badge badge-off' : 'badge badge-info'
  return <span className={className}>{STATUS_LABEL[status] ?? status}</span>
}

function scoreText(value?: number | null): string {
  if (value === null || value === undefined) return '—'
  return Number(value).toFixed(2)
}

interface ScoreFormModalProps {
  open: boolean
  // Sinh viên đang nhập điểm và lớp tương ứng.
  student: SectionStudent | null
  sectionLabel: string
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onSubmit: (score: string) => void
}

// Form nhập điểm cho một sinh viên trong lớp.
function ScoreFormModal({ open, student, sectionLabel, submitting, serverError, onClose, onSubmit }: ScoreFormModalProps) {
  const [score, setScore] = useState('')
  const [error, setError] = useState<string | undefined>()

  // Nạp lại điểm cũ mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setError(undefined)
    setScore(student?.totalScore == null ? '' : Number(student.totalScore).toFixed(2))
  }, [open, student])

  function handleSubmit() {
    // Chấp nhận dấu phẩy thập phân, đổi sang dấu chấm trước khi kiểm tra.
    const normalized = score.trim().replace(',', '.')
    const message = scoreError(normalized)
    setError(message)
    if (message) return
    onSubmit(normalized)
  }

  return (
    <Modal
      open={open}
      title={student?.totalScore == null ? 'Nhập điểm' : 'Sửa điểm'}
      onClose={onClose}
      width={520}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : 'Lưu điểm'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField label="Sinh viên">
          <input type="text" value={student ? `${student.studentCode} - ${student.fullName}` : ''} disabled />
        </FormField>
        <FormField label="Lớp học phần">
          <input type="text" value={sectionLabel} disabled />
        </FormField>
        <FormField
          label="Điểm tổng kết"
          required
          error={error}
          hint="Từ 0.00 đến 10.00, tối đa 2 chữ số thập phân. Điểm từ 5.00 là đạt."
        >
          <input
            type="text"
            inputMode="decimal"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder="8.50"
            autoFocus
          />
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

type TabKey = 'score' | 'report'

// Trang 13: nhập điểm theo lớp học phần và xem báo cáo học tập của sinh viên.
export default function GradesPage() {
  const toast = useToast()
  const [tab, setTab] = useState<TabKey>('score')

  // ---------- Phần nhập điểm ----------
  const [sections, setSections] = useState<Section[]>([])
  const [sectionsLoading, setSectionsLoading] = useState(true)
  const [sectionId, setSectionId] = useState('')

  const [roster, setRoster] = useState<SectionStudent[]>([])
  const [rosterLoading, setRosterLoading] = useState(false)
  const [rosterError, setRosterError] = useState<string | null>(null)
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)

  const [editingStudent, setEditingStudent] = useState<SectionStudent | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // ---------- Phần báo cáo ----------
  const [students, setStudents] = useState<Student[]>([])
  const [studentsLoading, setStudentsLoading] = useState(true)
  const [studentId, setStudentId] = useState('')
  const [report, setReport] = useState<StudentReport | null>(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)

  // Danh sách lớp học phần cho ô chọn (giữ cả lớp đã ẩn để xem lại điểm cũ).
  useEffect(() => {
    let alive = true
    setSectionsLoading(true)
    sectionsService
      .list()
      .then((list) => {
        if (alive) setSections(list)
      })
      .catch((err) => {
        if (alive) toast.show(getApiErrorMessage(err), 'error')
      })
      .finally(() => {
        if (alive) setSectionsLoading(false)
      })
    return () => {
      alive = false
    }
  }, [toast])

  // Danh sách sinh viên cho ô chọn ở tab báo cáo.
  useEffect(() => {
    let alive = true
    setStudentsLoading(true)
    studentsService
      .list()
      .then((list) => {
        if (alive) setStudents(list)
      })
      .catch((err) => {
        if (alive) toast.show(getApiErrorMessage(err), 'error')
      })
      .finally(() => {
        if (alive) setStudentsLoading(false)
      })
    return () => {
      alive = false
    }
  }, [toast])

  // Nạp danh sách sinh viên của lớp đang chọn.
  const loadRoster = useCallback(async () => {
    if (!sectionId) {
      setRoster([])
      setRosterLoading(false)
      return
    }
    setRosterLoading(true)
    setRosterError(null)
    try {
      const data = await resultsService.sectionStudents(Number(sectionId))
      setRoster(data)
    } catch (err) {
      setRoster([])
      setRosterError(getApiErrorMessage(err))
    } finally {
      setRosterLoading(false)
    }
  }, [sectionId])

  useEffect(() => {
    void loadRoster()
  }, [loadRoster])

  // Nạp báo cáo của sinh viên đang chọn.
  const loadReport = useCallback(async () => {
    if (!studentId) {
      setReport(null)
      setReportLoading(false)
      return
    }
    setReportLoading(true)
    setReportError(null)
    try {
      const data = await resultsService.studentReport(Number(studentId))
      setReport(data)
    } catch (err) {
      setReport(null)
      setReportError(getApiErrorMessage(err))
    } finally {
      setReportLoading(false)
    }
  }, [studentId])

  useEffect(() => {
    void loadReport()
  }, [loadReport])

  const selectedSection = useMemo(
    () => sections.find((item) => String(item.id) === sectionId) ?? null,
    [sections, sectionId],
  )
  const sectionLabel = selectedSection
    ? `${selectedSection.sectionCode} - ${selectedSection.courseName} (${selectedSection.semesterCode})`
    : ''

  const selectedStudent = useMemo(
    () => students.find((item) => String(item.id) === studentId) ?? null,
    [students, studentId],
  )

  // Tìm sinh viên trong lớp theo mã hoặc họ tên.
  const filteredRoster = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) return roster
    return roster.filter((row) =>
      [row.studentCode, row.fullName].filter(Boolean).join(' ').toLowerCase().includes(q),
    )
  }, [roster, keyword])

  const totalPages = Math.max(1, Math.ceil(filteredRoster.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filteredRoster.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  // Số sinh viên đã có điểm trong lớp.
  const gradedCount = useMemo(() => roster.filter((row) => row.totalScore != null).length, [roster])

  async function handleSaveScore(score: string) {
    if (!editingStudent || !selectedSection) return
    setSubmitting(true)
    setFormError(null)
    try {
      await resultsService.saveScore({
        studentId: editingStudent.studentId,
        sectionId: selectedSection.id,
        totalScore: Number(score),
      })
      toast.show('Đã lưu điểm', 'success')
      setEditingStudent(null)
      await loadRoster()
    } catch (err) {
      // Hiện đúng câu lỗi backend trả về.
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  // Xuất bảng điểm của sinh viên đang xem ra file CSV.
  function handleExportCsv() {
    if (!report || !selectedStudent) return
    const csv = resultsService.rowsToCsv(report.results)
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `bang-diem-${selectedStudent.studentCode}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.show('Đã xuất file CSV', 'success')
  }

  const rosterColumns: Column<SectionStudent>[] = [
    {
      key: 'studentCode',
      header: 'Mã sinh viên',
      width: '140px',
      render: (row) => row.studentCode,
    },
    {
      key: 'fullName',
      header: 'Họ tên',
      render: (row) => row.fullName,
    },
    {
      key: 'totalScore',
      header: 'Điểm',
      width: '110px',
      align: 'center',
      render: (row) => scoreText(row.totalScore),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '140px',
      render: (row) => (row.resultStatus ? <StatusBadge status={row.resultStatus} /> : <span className="badge badge-info">Chưa có điểm</span>),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '130px',
      render: (row) => (
        <div className="row-actions">
          <button type="button" className="btn btn-sm" onClick={() => setEditingStudent(row)}>
            {row.totalScore == null ? 'Nhập điểm' : 'Sửa điểm'}
          </button>
        </div>
      ),
    },
  ]

  const resultColumns: Column<AcademicResultRow>[] = [
    {
      key: 'course',
      header: 'Môn học',
      render: (row) => (
        <div>
          <div>{row.courseCode}</div>
          <small style={{ color: '#64748b' }}>{row.courseName}</small>
        </div>
      ),
    },
    {
      key: 'credits',
      header: 'Tín chỉ',
      width: '90px',
      align: 'center',
      render: (row) => row.credits,
    },
    {
      key: 'totalScore',
      header: 'Điểm',
      width: '90px',
      align: 'center',
      render: (row) => scoreText(row.totalScore),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '130px',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'updatedAt',
      header: 'Cập nhật',
      width: '160px',
      render: (row) => formatDateTime(row.updatedAt),
    },
  ]

  const debtColumns: Column<StudentReport['debtCourses'][number]>[] = [
    {
      key: 'courseCode',
      header: 'Mã môn',
      width: '120px',
      render: (row) => row.courseCode,
    },
    {
      key: 'courseName',
      header: 'Tên môn',
      render: (row) => row.courseName,
    },
    {
      key: 'credits',
      header: 'Tín chỉ',
      width: '90px',
      align: 'center',
      render: (row) => row.credits,
    },
  ]

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Điểm &amp; báo cáo</h1>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (tab === 'score') void loadRoster()
              else void loadReport()
            }}
            disabled={tab === 'score' ? rosterLoading : reportLoading}
          >
            Tải lại
          </button>
        </div>
      </div>

      <div className="filters">
        <button
          type="button"
          className={tab === 'score' ? 'btn btn-primary' : 'btn'}
          onClick={() => setTab('score')}
        >
          Nhập điểm theo lớp
        </button>
        <button
          type="button"
          className={tab === 'report' ? 'btn btn-primary' : 'btn'}
          onClick={() => setTab('report')}
        >
          Báo cáo sinh viên
        </button>
      </div>

      {tab === 'score' && (
        <>
          <div className="filters">
            <select
              value={sectionId}
              onChange={(e) => {
                setSectionId(e.target.value)
                setPage(0)
              }}
              aria-label="Chọn lớp học phần"
              disabled={sectionsLoading}
            >
              <option value="">
                {sectionsLoading ? 'Đang tải lớp học phần...' : '-- Chọn lớp học phần --'}
              </option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.sectionCode} - {section.courseName} ({section.semesterCode})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(0)
              }}
              placeholder="Tìm theo mã sinh viên hoặc họ tên"
              aria-label="Tìm sinh viên trong lớp"
              disabled={!sectionId}
            />
          </div>

          {!rosterLoading && !rosterError && roster.length > 0 && (
            <p className="field-hint" style={{ marginTop: 0 }}>
              Lớp {selectedSection?.sectionCode ?? ''}: {roster.length} sinh viên, đã nhập điểm {gradedCount}.
              {/* BE tự xếp trạng thái Đạt/Chưa đạt theo điểm, mốc đạt là 5.00. */}
            </p>
          )}

          <DataTable
            columns={rosterColumns}
            rows={pageRows}
            rowKey={(row) => row.studentId}
            loading={rosterLoading}
            error={rosterError}
            emptyText={
              !sectionId
                ? 'Chọn lớp học phần để nhập điểm'
                : roster.length === 0
                  ? 'Lớp này chưa có sinh viên đăng ký'
                  : 'Không có sinh viên khớp từ khóa'
            }
            onRetry={() => void loadRoster()}
          />

          {!rosterLoading && !rosterError && filteredRoster.length > 0 && (
            <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
          )}
        </>
      )}

      {tab === 'report' && (
        <>
          <div className="filters">
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              aria-label="Chọn sinh viên"
              disabled={studentsLoading}
            >
              <option value="">{studentsLoading ? 'Đang tải sinh viên...' : '-- Chọn sinh viên --'}</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.studentCode} - {student.fullName}
                </option>
              ))}
            </select>
          </div>

          {reportLoading && <div className="state state-loading">Đang tải báo cáo...</div>}

          {!reportLoading && reportError && (
            <div className="state state-error">
              <p>{reportError}</p>
              <button type="button" className="btn btn-sm" onClick={() => void loadReport()}>
                Thử lại
              </button>
            </div>
          )}

          {!reportLoading && !reportError && !report && (
            <div className="state state-empty">Chọn sinh viên để xem báo cáo học tập</div>
          )}

          {!reportLoading && !reportError && report && (
            <>
              <div className="stat-grid">
                <div className="stat-card">
                  <span className="stat-label">Tín chỉ đã đạt</span>
                  <span className="stat-value">{report.passedCredits}</span>
                  <span className="stat-note">Tính theo các môn đã đạt</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Số môn nợ</span>
                  <span className="stat-value">{report.debtCount}</span>
                  <span className="stat-note">Môn chưa đạt và chưa học lại đạt</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Số môn đã có điểm</span>
                  <span className="stat-value">{report.results.length}</span>
                  <span className="stat-note">Tổng số dòng kết quả học tập</span>
                </div>
              </div>

              <div className="panel-head">
                <h3 style={{ margin: 0, fontSize: 16 }}>Bảng điểm</h3>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={handleExportCsv}
                    disabled={report.results.length === 0}
                  >
                    Xuất CSV
                  </button>
                </div>
              </div>

              <DataTable
                columns={resultColumns}
                rows={report.results}
                rowKey={(row) => row.id}
                emptyText="Sinh viên chưa có kết quả học tập nào"
              />

              <div className="panel-head" style={{ marginTop: 18 }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>Môn nợ</h3>
              </div>

              <DataTable
                columns={debtColumns}
                rows={report.debtCourses}
                rowKey={(row) => row.courseId ?? row.courseCode}
                emptyText="Sinh viên không có môn nợ nào"
              />

            </>
          )}
        </>
      )}

      <ScoreFormModal
        open={editingStudent !== null}
        student={editingStudent}
        sectionLabel={sectionLabel}
        submitting={submitting}
        serverError={formError}
        onClose={() => {
          setEditingStudent(null)
          setFormError(null)
        }}
        onSubmit={(score) => void handleSaveScore(score)}
      />
    </div>
  )
}
