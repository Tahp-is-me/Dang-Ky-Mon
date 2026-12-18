import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { sectionsService, type CreateSectionPayload, type UpdateSectionPayload } from '../../services/sections.service'
import { coursesService } from '../../services/courses.service'
import { semestersService } from '../../services/semesters.service'
import { lecturersService } from '../../services/lecturers.service'
import type { Course, Lecturer, Section, SectionStatus, Semester } from '../../types'
import { hasError, positiveIntError, requiredError } from '../../utils/validation'

// Nhãn tiếng Việt cho trạng thái lớp học phần.
const STATUS_LABEL: Record<SectionStatus, string> = {
  open: 'Đang mở',
  closed: 'Đã đóng',
  cancelled: 'Đã huỷ',
}

function statusBadgeClass(status: SectionStatus): string {
  if (status === 'open') return 'badge badge-ok'
  if (status === 'closed') return 'badge badge-off'
  return 'badge badge-info'
}

// Giá trị của form dùng chung cho cả thêm và sửa.
interface SectionFormValues {
  sectionCode: string
  courseId: string
  semesterId: string
  lecturerId: string
  maxCapacity: string
  status: SectionStatus
}

const EMPTY_FORM: SectionFormValues = {
  sectionCode: '',
  courseId: '',
  semesterId: '',
  lecturerId: '',
  maxCapacity: '',
  status: 'open',
}

interface SectionFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa lớp này.
  editing: Section | null
  courses: Course[]
  semesters: Semester[]
  lecturers: Lecturer[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: SectionFormValues) => void
  onUpdate: (values: SectionFormValues) => void
}

// Một form dùng cho cả thêm và sửa.
// BE không cho đổi môn học và học kỳ sau khi tạo, nên hai ô này khoá ở chế độ sửa.
function SectionFormModal({
  open,
  editing,
  courses,
  semesters,
  lecturers,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: SectionFormModalProps) {
  const [values, setValues] = useState<SectionFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        sectionCode: editing.sectionCode,
        courseId: String(editing.courseId),
        semesterId: String(editing.semesterId),
        lecturerId: String(editing.lecturerId),
        maxCapacity: String(editing.maxCapacity ?? ''),
        status: editing.status,
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof SectionFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    next.sectionCode = requiredError(values.sectionCode, 'Mã lớp học phần')
    if (!next.sectionCode && /\s/.test(values.sectionCode.trim())) {
      next.sectionCode = 'Mã lớp học phần không được chứa khoảng trắng'
    }
    if (!next.sectionCode && values.sectionCode.trim().length > 50) {
      next.sectionCode = 'Mã lớp học phần tối đa 50 ký tự'
    }

    if (!editing) {
      if (!values.courseId) next.courseId = 'Chọn môn học'
      if (!values.semesterId) next.semesterId = 'Chọn học kỳ'
    }

    if (!values.lecturerId) next.lecturerId = 'Chọn giảng viên'

    next.maxCapacity = positiveIntError(values.maxCapacity, 'Sĩ số tối đa')
    if (!next.maxCapacity) {
      const n = Number(values.maxCapacity)
      if (n > 1000) next.maxCapacity = 'Sĩ số tối đa không được vượt quá 1000'
      // BE không cho đặt sĩ số nhỏ hơn số sinh viên đã đăng ký.
      else if (editing && n < editing.currentEnrollment) {
        next.maxCapacity = `Sĩ số tối đa không được nhỏ hơn số sinh viên đã đăng ký (${editing.currentEnrollment})`
      }
    }

    setErrors(next)
    return !hasError(next)
  }

  function handleSubmit() {
    if (!validate()) return
    if (editing) onUpdate(values)
    else onCreate(values)
  }

  const fixedSelects = Boolean(editing)

  return (
    <Modal
      open={open}
      title={editing ? 'Sửa lớp học phần' : 'Thêm lớp học phần'}
      onClose={onClose}
      width={680}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm lớp học phần'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField label="Mã lớp học phần" required error={errors.sectionCode} hint="Ví dụ: INT1001_01">
          <input
            type="text"
            value={values.sectionCode}
            onChange={(e) => setField('sectionCode', e.target.value)}
            placeholder="INT1001_01"
          />
        </FormField>

        <FormField
          label="Môn học"
          required
          error={errors.courseId}
          hint={fixedSelects ? 'Không đổi được sau khi tạo lớp' : undefined}
        >
          <select
            value={values.courseId}
            disabled={fixedSelects}
            onChange={(e) => setField('courseId', e.target.value)}
          >
            <option value="">-- Chọn môn học --</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.courseCode} - {course.courseName}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Học kỳ"
          required
          error={errors.semesterId}
          hint={fixedSelects ? 'Không đổi được sau khi tạo lớp' : undefined}
        >
          <select
            value={values.semesterId}
            disabled={fixedSelects}
            onChange={(e) => setField('semesterId', e.target.value)}
          >
            <option value="">-- Chọn học kỳ --</option>
            {semesters.map((semester) => (
              <option key={semester.id} value={semester.id}>
                {semester.semesterCode} - {semester.semesterName}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Giảng viên" required error={errors.lecturerId}>
          <select value={values.lecturerId} onChange={(e) => setField('lecturerId', e.target.value)}>
            <option value="">-- Chọn giảng viên --</option>
            {lecturers.map((lecturer) => (
              <option key={lecturer.id} value={lecturer.id}>
                {lecturer.lecturerCode} - {lecturer.fullName}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Sĩ số tối đa"
          required
          error={errors.maxCapacity}
          hint={editing ? `Đã đăng ký: ${editing.currentEnrollment} sinh viên` : 'Số sinh viên tối đa, lớn hơn 0'}
        >
          <input
            type="number"
            min={1}
            step={1}
            value={values.maxCapacity}
            onChange={(e) => setField('maxCapacity', e.target.value)}
            placeholder="45"
          />
        </FormField>

        {editing && (
          <FormField label="Trạng thái" required hint="Lớp mới tạo luôn ở trạng thái Đang mở">
            <select
              value={values.status}
              onChange={(e) => setField('status', e.target.value as SectionStatus)}
            >
              <option value="open">Đang mở</option>
              <option value="closed">Đã đóng</option>
              <option value="cancelled">Đã huỷ</option>
            </select>
          </FormField>
        )}
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 10: quản lý lớp học phần.
export default function SectionsPage() {
  const toast = useToast()

  const [sections, setSections] = useState<Section[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [lecturers, setLecturers] = useState<Lecturer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [semesterFilter, setSemesterFilter] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [lecturerFilter, setLecturerFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Section | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirmHide, setConfirmHide] = useState<Section | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // API danh sách chỉ trả lớp đang hiện (is_public = 1).
      const list = await sectionsService.list()
      setSections(list)
    } catch (err) {
      setSections([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Dữ liệu cho các ô chọn; lỗi không chặn bảng nên bỏ qua.
  useEffect(() => {
    let alive = true
    Promise.all([coursesService.list(), semestersService.list(), lecturersService.list()])
      .then(([courseList, semesterList, lecturerList]) => {
        if (!alive) return
        setCourses(courseList)
        setSemesters(semesterList)
        setLecturers(lecturerList)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  // Chỉ cho chọn môn và học kỳ đang hoạt động khi tạo lớp mới (BE chặn môn/học kỳ đã ẩn).
  const activeCourses = useMemo(() => courses.filter((item) => item.isPublic !== 0), [courses])
  const activeSemesters = useMemo(() => semesters.filter((item) => item.isPublic !== 0), [semesters])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return sections.filter((section) => {
      if (q) {
        const haystack = [
          section.sectionCode,
          section.courseCode,
          section.courseName,
          section.lecturerCode,
          section.lecturerName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (semesterFilter && String(section.semesterId) !== semesterFilter) return false
      if (courseFilter && String(section.courseId) !== courseFilter) return false
      if (lecturerFilter && String(section.lecturerId) !== lecturerFilter) return false
      if (statusFilter && section.status !== statusFilter) return false
      return true
    })
  }, [sections, keyword, semesterFilter, courseFilter, lecturerFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(section: Section) {
    setEditing(section)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: SectionFormValues) {
    const sectionCode = values.sectionCode.trim()

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (sections.some((item) => item.sectionCode.toLowerCase() === sectionCode.toLowerCase())) {
      setFormError(`Mã lớp học phần ${sectionCode} đã tồn tại`)
      return
    }

    const payload: CreateSectionPayload = {
      sectionCode,
      courseId: Number(values.courseId),
      semesterId: Number(values.semesterId),
      lecturerId: Number(values.lecturerId),
      maxCapacity: Number(values.maxCapacity),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await sectionsService.create(payload)
      toast.show('Đã thêm lớp học phần', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: SectionFormValues) {
    if (!editing) return
    const sectionCode = values.sectionCode.trim()

    if (
      sections.some(
        (item) => item.id !== editing.id && item.sectionCode.toLowerCase() === sectionCode.toLowerCase(),
      )
    ) {
      setFormError(`Mã lớp học phần ${sectionCode} đã được dùng bởi lớp khác`)
      return
    }

    const payload: UpdateSectionPayload = {
      sectionCode,
      lecturerId: Number(values.lecturerId),
      maxCapacity: Number(values.maxCapacity),
      status: values.status,
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await sectionsService.update(editing.id, payload)
      toast.show('Đã cập nhật lớp học phần', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleHide() {
    if (!confirmHide) return
    setConfirming(true)
    try {
      // BE chỉ ẩn lớp (is_public = 0) và chuyển trạng thái sang cancelled.
      await sectionsService.remove(confirmHide.id)
      toast.show('Đã xoá lớp học phần', 'success')
      setConfirmHide(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Section>[] = [
    { key: 'sectionCode', header: 'Mã lớp', width: '130px' },
    {
      key: 'course',
      header: 'Môn học',
      render: (row) => (
        <div>
          <div>{row.courseName}</div>
          <small style={{ color: '#64748b' }}>
            {row.courseCode} · {row.credits} TC
          </small>
        </div>
      ),
    },
    {
      key: 'semester',
      header: 'Học kỳ',
      width: '150px',
      render: (row) => row.semesterCode,
    },
    {
      key: 'lecturer',
      header: 'Giảng viên',
      render: (row) => (
        <div>
          <div>{row.lecturerName}</div>
          <small style={{ color: '#64748b' }}>{row.lecturerCode}</small>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Sĩ số',
      width: '110px',
      align: 'center',
      render: (row) => (
        <div>
          <div>
            {row.currentEnrollment}/{row.maxCapacity}
          </div>
          <small style={{ color: '#64748b' }}>còn {row.availableSlots}</small>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '110px',
      render: (row) => <span className={statusBadgeClass(row.status)}>{STATUS_LABEL[row.status]}</span>,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '150px',
      render: (row) => (
        <div className="row-actions">
          <button type="button" className="btn btn-sm" onClick={() => openEdit(row)}>
            Sửa
          </button>
          <button
            type="button"
            className="btn btn-sm"
            // BE chặn ẩn lớp đã có sinh viên đăng ký.
            disabled={row.currentEnrollment > 0}
            title={
              row.currentEnrollment > 0
                ? 'Lớp đã có sinh viên đăng ký, không ẩn được. Hãy đổi trạng thái sang Đã huỷ.'
                : 'Xoá lớp học phần'
            }
            onClick={() => setConfirmHide(row)}
          >
            Xoá
          </button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý lớp học phần</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm lớp học phần
          </button>
        </div>
      </div>

      <div className="filters">
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value)
            setPage(0)
          }}
          placeholder="Tìm theo mã lớp, môn học, giảng viên"
          aria-label="Tìm lớp học phần"
        />
        <select
          value={semesterFilter}
          onChange={(e) => {
            setSemesterFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo học kỳ"
        >
          <option value="">Tất cả học kỳ</option>
          {semesters.map((semester) => (
            <option key={semester.id} value={semester.id}>
              {semester.semesterCode}
            </option>
          ))}
        </select>
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo môn học"
        >
          <option value="">Tất cả môn học</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.courseCode}
            </option>
          ))}
        </select>
        <select
          value={lecturerFilter}
          onChange={(e) => {
            setLecturerFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo giảng viên"
        >
          <option value="">Tất cả giảng viên</option>
          {lecturers.map((lecturer) => (
            <option key={lecturer.id} value={lecturer.id}>
              {lecturer.lecturerCode}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="open">Đang mở</option>
          <option value="closed">Đã đóng</option>
          <option value="cancelled">Đã huỷ</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText={
          sections.length === 0
            ? 'Chưa có lớp học phần nào trong hệ thống'
            : 'Không có lớp học phần khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <SectionFormModal
        open={formOpen}
        editing={editing}
        courses={activeCourses}
        semesters={activeSemesters}
        lecturers={lecturers}
        submitting={submitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(values) => void handleCreate(values)}
        onUpdate={(values) => void handleUpdate(values)}
      />

      {confirmHide && (
        <ConfirmDialog
          open
          title="Xoá lớp học phần"
          message={`Xoá lớp ${confirmHide.sectionCode} (${confirmHide.courseName})? Lớp sẽ bị xoá khỏi danh sách. Không thể hoàn tác.`}
          confirmText="Xoá lớp học phần"
          danger
          loading={confirming}
          onConfirm={() => void handleHide()}
          onCancel={() => setConfirmHide(null)}
        />
      )}
    </div>
  )
}
