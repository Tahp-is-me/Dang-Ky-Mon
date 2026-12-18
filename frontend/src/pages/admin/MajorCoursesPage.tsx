import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { majorCoursesService } from '../../services/majorCourses.service'
import { majorsService } from '../../services/majors.service'
import { coursesService } from '../../services/courses.service'
import type { Course, CourseType, Major, MajorCourseRow } from '../../types'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface MajorCourseFormValues {
  courseId: string
  courseType: CourseType
}

const EMPTY_FORM: MajorCourseFormValues = {
  courseId: '',
  courseType: 'mandatory',
}

interface MajorCourseFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa loại môn của dòng này.
  editing: MajorCourseRow | null
  majorName: string
  courses: Course[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: MajorCourseFormValues) => void
  onUpdate: (values: MajorCourseFormValues) => void
}

// Một form dùng cho cả thêm và sửa.
// Khi sửa chỉ đổi được loại môn, ngành và môn học bị khoá.
function MajorCourseFormModal({
  open,
  editing,
  majorName,
  courses,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: MajorCourseFormModalProps) {
  const [values, setValues] = useState<MajorCourseFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({ courseId: String(editing.course.id), courseType: editing.courseType })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField<K extends keyof MajorCourseFormValues>(key: K, value: MajorCourseFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    if (!editing && !values.courseId) {
      next.courseId = 'Vui lòng chọn môn học'
    }
    if (!values.courseType) {
      next.courseType = 'Vui lòng chọn loại môn'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  function handleSubmit() {
    if (!validate()) return
    if (editing) onUpdate(values)
    else onCreate(values)
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Sửa môn trong chương trình' : 'Thêm môn vào chương trình'}
      onClose={onClose}
      width={600}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm môn'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField label="Ngành học" required hint="Ngành đang chọn ở trang danh sách">
          <input type="text" value={majorName} disabled />
        </FormField>

        <FormField label="Môn học" required error={errors.courseId}>
          <select
            value={values.courseId}
            disabled={Boolean(editing)}
            onChange={(e) => setField('courseId', e.target.value)}
          >
            <option value="">-- Chọn môn học --</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.courseCode} - {course.courseName} ({course.credits} TC)
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Loại môn" required error={errors.courseType}>
          <select
            value={values.courseType}
            onChange={(e) => setField('courseType', e.target.value as CourseType)}
          >
            <option value="mandatory">Bắt buộc</option>
            <option value="elective">Tự chọn</option>
          </select>
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 7: chương trình đào tạo (môn học theo từng ngành).
export default function MajorCoursesPage() {
  const toast = useToast()

  const [majors, setMajors] = useState<Major[]>([])
  const [majorsLoading, setMajorsLoading] = useState(true)
  const [selectedMajorId, setSelectedMajorId] = useState('')

  const [rows, setRows] = useState<MajorCourseRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [courses, setCourses] = useState<Course[]>([])

  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  // Lọc theo tình trạng môn trong danh mục: mặc định chỉ hiện môn đang hiện; chọn 'hidden' để xem môn đã ẩn.
  const [statusFilter, setStatusFilter] = useState('visible')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MajorCourseRow | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<MajorCourseRow | null>(null)
  const [confirming, setConfirming] = useState(false)

  // Nạp danh sách ngành để chọn ở đầu trang.
  useEffect(() => {
    let alive = true
    setMajorsLoading(true)
    majorsService
      .list()
      .then((data) => {
        if (!alive) return
        setMajors(data)
        // Chọn sẵn ngành đầu tiên để trang có dữ liệu ngay.
        if (data.length > 0) setSelectedMajorId((prev) => prev || String(data[0].id))
      })
      .catch((err) => {
        if (alive) toast.show(getApiErrorMessage(err), 'error')
      })
      .finally(() => {
        if (alive) setMajorsLoading(false)
      })
    return () => {
      alive = false
    }
  }, [toast])

  // Danh sách môn học cho ô chọn trong form (gồm cả môn đã ẩn).
  useEffect(() => {
    coursesService
      .search({ page: 0, size: 1000 })
      .then((res) => setCourses(res.content))
      .catch(() => setCourses([]))
  }, [])

  const load = useCallback(async () => {
    if (!selectedMajorId) {
      setRows([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await majorCoursesService.listByMajor(Number(selectedMajorId))
      setRows(data)
    } catch (err) {
      setRows([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [selectedMajorId])

  useEffect(() => {
    void load()
  }, [load])

  const selectedMajor = useMemo(
    () => majors.find((item) => String(item.id) === selectedMajorId) ?? null,
    [majors, selectedMajorId],
  )

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return rows.filter((row) => {
      if (q) {
        const haystack = [row.course?.courseCode, row.course?.courseName].filter(Boolean).join(' ').toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (typeFilter && row.courseType !== typeFilter) return false
      if (statusFilter === 'hidden') {
        if (row.course?.isPublic === 1) return false
      } else if (row.course?.isPublic !== 1) return false
      return true
    })
  }, [rows, keyword, typeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  const counts = useMemo(() => {
    const mandatory = rows.filter((row) => row.courseType === 'mandatory').length
    const elective = rows.filter((row) => row.courseType === 'elective').length
    return { mandatory, elective }
  }, [rows])

  function openCreate() {
    if (!selectedMajorId) {
      toast.show('Vui lòng chọn ngành học trước', 'error')
      return
    }
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(row: MajorCourseRow) {
    setEditing(row)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: MajorCourseFormValues) {
    const courseId = Number(values.courseId)
    const course = courses.find((item) => item.id === courseId)

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (rows.some((row) => row.course?.id === courseId)) {
      setFormError(`Môn ${course ? `${course.courseCode} - ${course.courseName}` : ''} đã có trong ngành này`)
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await majorCoursesService.add(Number(selectedMajorId), courseId, values.courseType)
      toast.show('Đã thêm môn vào chương trình đào tạo', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: MajorCourseFormValues) {
    if (!editing) return
    setSubmitting(true)
    setFormError(null)
    try {
      await majorCoursesService.updateType(editing.id, values.courseType)
      toast.show('Đã cập nhật loại môn', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirm() {
    if (!confirm) return
    setConfirming(true)
    try {
      // BE xoá hẳn dòng phân công môn trong ngành, không phải xoá mềm.
      await majorCoursesService.remove(confirm.id)
      toast.show('Đã gỡ môn khỏi ngành', 'success')
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<MajorCourseRow>[] = [
    {
      key: 'courseCode',
      header: 'Mã môn',
      width: '120px',
      render: (row) => row.course?.courseCode ?? '—',
    },
    {
      key: 'courseName',
      header: 'Tên môn học',
      render: (row) => row.course?.courseName ?? '—',
    },
    {
      key: 'credits',
      header: 'Tín chỉ',
      width: '90px',
      align: 'center',
      render: (row) => row.course?.credits ?? '—',
    },
    {
      key: 'courseType',
      header: 'Loại môn',
      width: '120px',
      render: (row) =>
        row.courseType === 'mandatory' ? (
          <span className="badge badge-ok">Bắt buộc</span>
        ) : (
          <span className="badge badge-info">Tự chọn</span>
        ),
    },
    {
      key: 'courseStatus',
      // Trạng thái của chính môn trong danh mục môn học, không phải của dòng này.
      header: 'Hiển thị',
      width: '150px',
      render: (row) =>
        row.course?.isPublic === 1 ? (
          <span className="badge badge-ok">Đang hiện</span>
        ) : (
          <span className="badge badge-off">Đã ẩn</span>
        ),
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
          <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirm(row)}>
            Gỡ
          </button>
        </div>
      ),
    },
  ]

  const emptyText = !selectedMajorId
    ? 'Chọn ngành học để xem chương trình đào tạo'
    : rows.length === 0
      ? 'Ngành này chưa có môn học nào trong chương trình'
      : 'Không có môn học khớp bộ lọc'

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Chương trình đào tạo</h1>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn"
            onClick={() => void load()}
            disabled={loading || !selectedMajorId}
          >
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate} disabled={!selectedMajorId}>
            Thêm môn vào ngành
          </button>
        </div>
      </div>

      <div className="filters">
        <select
          value={selectedMajorId}
          onChange={(e) => {
            setSelectedMajorId(e.target.value)
            setPage(0)
          }}
          aria-label="Chọn ngành học"
          disabled={majorsLoading}
        >
          {majors.length === 0 && <option value="">{majorsLoading ? 'Đang tải ngành...' : 'Chưa có ngành học'}</option>}
          {majors.map((major) => (
            <option key={major.id} value={major.id}>
              {major.majorCode} - {major.majorName}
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
          placeholder="Tìm theo mã hoặc tên môn"
          aria-label="Tìm môn trong chương trình"
        />
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo loại môn"
        >
          <option value="">Tất cả loại môn</option>
          <option value="mandatory">Bắt buộc</option>
          <option value="elective">Tự chọn</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo tình trạng môn trong danh mục"
        >
          <option value="visible">Môn đang hiện</option>
          <option value="hidden">Môn đã ẩn</option>
        </select>
      </div>

      {!loading && !error && rows.length > 0 && (
        <p className="field-hint" style={{ marginTop: 0 }}>
          Tổng {rows.length} môn: {counts.mandatory} bắt buộc, {counts.elective} tự chọn.
        </p>
      )}

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText={emptyText}
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <MajorCourseFormModal
        open={formOpen}
        editing={editing}
        majorName={selectedMajor ? `${selectedMajor.majorCode} - ${selectedMajor.majorName}` : ''}
        courses={courses}
        submitting={submitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(values) => void handleCreate(values)}
        onUpdate={(values) => void handleUpdate(values)}
      />

      {confirm && (
        <ConfirmDialog
          open
          title="Gỡ môn khỏi ngành"
          message={`Gỡ môn ${confirm.course?.courseName ?? ''} (${confirm.course?.courseCode ?? ''}) khỏi chương trình đào tạo? Thao tác này xoá hẳn dòng phân công, không khôi phục được.`}
          confirmText="Gỡ khỏi ngành"
          danger
          loading={confirming}
          onConfirm={() => void handleConfirm()}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
