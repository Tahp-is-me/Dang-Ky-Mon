import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { coursesService, type CoursePayload } from '../../services/courses.service'
import type { Course } from '../../types'
import { hasError, positiveIntError, requiredError } from '../../utils/validation'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface CourseFormValues {
  courseCode: string
  courseName: string
  credits: string
  description: string
}

const EMPTY_FORM: CourseFormValues = {
  courseCode: '',
  courseName: '',
  credits: '',
  description: '',
}

interface CourseFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa môn này.
  editing: Course | null
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: CourseFormValues) => void
  onUpdate: (values: CourseFormValues) => void
}

// Một form dùng cho cả thêm và sửa.
// BE không cho đổi mã môn khi sửa, nên ô mã bị khoá ở chế độ sửa.
function CourseFormModal({
  open,
  editing,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: CourseFormModalProps) {
  const [values, setValues] = useState<CourseFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        courseCode: editing.courseCode,
        courseName: editing.courseName ?? '',
        credits: String(editing.credits ?? ''),
        description: editing.description ?? '',
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof CourseFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    if (!editing) {
      next.courseCode = requiredError(values.courseCode, 'Mã môn học')
      if (!next.courseCode && /\s/.test(values.courseCode.trim())) {
        next.courseCode = 'Mã môn học không được chứa khoảng trắng'
      }
      if (!next.courseCode && values.courseCode.trim().length > 50) {
        next.courseCode = 'Mã môn học tối đa 50 ký tự'
      }
    }

    next.courseName = requiredError(values.courseName, 'Tên môn học')
    if (!next.courseName && values.courseName.trim().length > 255) {
      next.courseName = 'Tên môn học tối đa 255 ký tự'
    }

    next.credits = positiveIntError(values.credits, 'Số tín chỉ')

    if (values.description.trim().length > 500) {
      next.description = 'Mô tả tối đa 500 ký tự'
    }

    setErrors(next)
    return !hasError(next)
  }

  function handleSubmit() {
    if (!validate()) return
    if (editing) onUpdate(values)
    else onCreate(values)
  }

  const codeLocked = Boolean(editing)

  return (
    <Modal
      open={open}
      title={editing ? 'Sửa môn học' : 'Thêm môn học'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm môn học'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      {codeLocked && (
        <p className="field-hint" style={{ marginTop: 0 }}>
          Hệ thống không cho đổi mã môn học sau khi đã tạo.
        </p>
      )}

      <div className="form-grid">
        <FormField label="Mã môn học" required error={errors.courseCode} hint="Ví dụ: INT2203">
          <input
            type="text"
            value={values.courseCode}
            disabled={codeLocked}
            onChange={(e) => setField('courseCode', e.target.value)}
            placeholder="INT2203"
          />
        </FormField>

        <FormField label="Tên môn học" required error={errors.courseName}>
          <input
            type="text"
            value={values.courseName}
            onChange={(e) => setField('courseName', e.target.value)}
            placeholder="Lập trình hướng đối tượng"
          />
        </FormField>

        <FormField label="Số tín chỉ" required error={errors.credits} hint="Số nguyên lớn hơn 0">
          <input
            type="number"
            min={1}
            value={values.credits}
            onChange={(e) => setField('credits', e.target.value)}
            placeholder="3"
          />
        </FormField>

        <FormField label="Mô tả" error={errors.description} hint="Không bắt buộc">
          <textarea
            rows={3}
            value={values.description}
            onChange={(e) => setField('description', e.target.value)}
            placeholder="Mô tả ngắn về môn học"
          />
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 6: quản lý môn học.
export default function CoursesPage() {
  const toast = useToast()

  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [creditsFilter, setCreditsFilter] = useState('')
  // Lọc theo cột Hiển thị: mặc định chỉ hiện mục đang hiện; chọn 'hidden' để xem mục đã ẩn.
  const [visibilityFilter, setVisibilityFilter] = useState('visible')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<{ kind: 'hide' | 'show'; course: Course } | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Dùng API tìm kiếm với size lớn để lấy cả môn đã ẩn (isPublic rỗng = tất cả).
      const res = await coursesService.search({ page: 0, size: 1000 })
      setCourses(res.content)
    } catch (err) {
      setCourses([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Danh sách số tín chỉ có trong dữ liệu, dùng cho bộ lọc.
  const creditOptions = useMemo(() => {
    return Array.from(new Set(courses.map((item) => item.credits))).sort((a, b) => a - b)
  }, [courses])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return courses.filter((course) => {
      if (q) {
        const haystack = [course.courseCode, course.courseName, course.description]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (creditsFilter && String(course.credits) !== creditsFilter) return false
      if (visibilityFilter === 'hidden') {
        if (course.isPublic === 1) return false
      } else if (course.isPublic !== 1) return false
      return true
    })
  }, [courses, keyword, creditsFilter, visibilityFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(course: Course) {
    setEditing(course)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: CourseFormValues) {
    const courseCode = values.courseCode.trim()

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (courses.some((item) => item.courseCode.toLowerCase() === courseCode.toLowerCase())) {
      setFormError(`Mã môn học ${courseCode} đã tồn tại`)
      return
    }

    const payload: CoursePayload = {
      courseCode,
      courseName: values.courseName.trim(),
      credits: Number(values.credits),
      description: values.description.trim(),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await coursesService.create(payload)
      toast.show('Đã thêm môn học', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: CourseFormValues) {
    if (!editing) return

    const payload: CoursePayload = {
      // BE giữ nguyên mã môn học khi sửa, chỉ cần gửi lại.
      courseCode: editing.courseCode,
      courseName: values.courseName.trim(),
      credits: Number(values.credits),
      description: values.description.trim(),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await coursesService.update(editing.id, payload)
      toast.show('Đã cập nhật môn học', 'success')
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
    const { kind, course } = confirm
    setConfirming(true)
    try {
      if (kind === 'hide') {
        // Xoá mềm: BE đổi is_public về 0, dữ liệu vẫn còn.
        await coursesService.remove(course.id)
        toast.show('Đã ẩn môn học', 'success')
      } else {
        await coursesService.toggleStatus(course.id)
        toast.show('Đã hiện lại môn học', 'success')
      }
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Course>[] = [
    { key: 'courseCode', header: 'Mã môn', width: '120px' },
    { key: 'courseName', header: 'Tên môn học' },
    {
      key: 'credits',
      header: 'Tín chỉ',
      width: '90px',
      align: 'center',
    },
    {
      key: 'description',
      header: 'Mô tả',
      render: (row) => (row.description ? row.description : <span style={{ color: '#94a3b8' }}>—</span>),
    },
    {
      key: 'isPublic',
      header: 'Hiển thị',
      width: '100px',
      render: (row) =>
        row.isPublic === 1 ? (
          <span className="badge badge-ok">Đang hiện</span>
        ) : (
          <span className="badge badge-off">Đã ẩn</span>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '150px',
      render: (row) => {
        const hidden = row.isPublic !== 1
        return (
          <div className="row-actions">
            <button type="button" className="btn btn-sm" onClick={() => openEdit(row)}>
              Sửa
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setConfirm({ kind: hidden ? 'show' : 'hide', course: row })}
            >
              {hidden ? 'Hiện' : 'Ẩn'}
            </button>
          </div>
        )
      },
    },
  ]

  const confirmText = confirm
    ? confirm.kind === 'hide'
      ? {
          title: 'Ẩn môn học',
          message: `Ẩn môn ${confirm.course.courseName} (${confirm.course.courseCode})? Môn không bị xoá khỏi hệ thống.`,
          confirmText: 'Ẩn môn học',
          danger: true,
        }
      : {
          title: 'Hiện lại môn học',
          message: `Hiện lại môn ${confirm.course.courseName} (${confirm.course.courseCode})?`,
          confirmText: 'Hiện lại',
          danger: false,
        }
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý môn học</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm môn học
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
          placeholder="Tìm theo mã, tên môn, mô tả"
          aria-label="Tìm môn học"
        />
        <select
          value={creditsFilter}
          onChange={(e) => {
            setCreditsFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo số tín chỉ"
        >
          <option value="">Tất cả tín chỉ</option>
          {creditOptions.map((item) => (
            <option key={item} value={item}>
              {item} tín chỉ
            </option>
          ))}
        </select>
        <select
          value={visibilityFilter}
          onChange={(e) => {
            setVisibilityFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo trạng thái hiển thị"
        >
          <option value="visible">Đang hiện</option>
          <option value="hidden">Đã ẩn</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText={
          courses.length === 0 ? 'Chưa có môn học nào trong hệ thống' : 'Không có môn học khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <CourseFormModal
        open={formOpen}
        editing={editing}
        submitting={submitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(values) => void handleCreate(values)}
        onUpdate={(values) => void handleUpdate(values)}
      />

      {confirm && confirmText && (
        <ConfirmDialog
          open
          title={confirmText.title}
          message={confirmText.message}
          confirmText={confirmText.confirmText}
          danger={confirmText.danger}
          loading={confirming}
          onConfirm={() => void handleConfirm()}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
