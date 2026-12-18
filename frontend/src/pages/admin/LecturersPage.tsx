import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { lecturersService, type LecturerPayload } from '../../services/lecturers.service'
import type { Lecturer } from '../../types'
import { emailError, hasError, requiredError } from '../../utils/validation'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface LecturerFormValues {
  lecturerCode: string
  fullName: string
  email: string
  department: string
}

const EMPTY_FORM: LecturerFormValues = {
  lecturerCode: '',
  fullName: '',
  email: '',
  department: '',
}

interface LecturerFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa giảng viên này.
  editing: Lecturer | null
  departments: string[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: LecturerFormValues) => void
  onUpdate: (values: LecturerFormValues) => void
}

// Một form dùng cho cả thêm và sửa.
// BE không cho đổi mã giảng viên khi sửa, nên ô mã bị khoá ở chế độ sửa.
function LecturerFormModal({
  open,
  editing,
  departments,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: LecturerFormModalProps) {
  const [values, setValues] = useState<LecturerFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        lecturerCode: editing.lecturerCode,
        fullName: editing.fullName ?? '',
        email: editing.email ?? '',
        department: editing.department ?? '',
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof LecturerFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}
    if (!editing) {
      next.lecturerCode = requiredError(values.lecturerCode, 'Mã giảng viên')
      if (!next.lecturerCode && /\s/.test(values.lecturerCode.trim())) {
        next.lecturerCode = 'Mã giảng viên không được chứa khoảng trắng'
      }
      if (!next.lecturerCode && values.lecturerCode.trim().length > 50) {
        next.lecturerCode = 'Mã giảng viên tối đa 50 ký tự'
      }
    }

    next.fullName = requiredError(values.fullName, 'Họ và tên')
    if (!next.fullName && values.fullName.trim().length > 100) {
      next.fullName = 'Họ và tên tối đa 100 ký tự'
    }

    next.email = emailError(values.email)
    if (!next.email && values.email.trim().length > 255) {
      next.email = 'Email tối đa 255 ký tự'
    }

    next.department = requiredError(values.department, 'Khoa/Bộ môn')
    if (!next.department && values.department.trim().length > 100) {
      next.department = 'Khoa/Bộ môn tối đa 100 ký tự'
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
      title={editing ? 'Sửa giảng viên' : 'Thêm giảng viên'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm giảng viên'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      {codeLocked && (
        <p className="field-hint" style={{ marginTop: 0 }}>
          Hệ thống không cho đổi mã giảng viên sau khi đã tạo.
        </p>
      )}

      <div className="form-grid">
        <FormField label="Mã giảng viên" required error={errors.lecturerCode} hint="Ví dụ: GV001">
          <input
            type="text"
            value={values.lecturerCode}
            disabled={codeLocked}
            onChange={(e) => setField('lecturerCode', e.target.value)}
            placeholder="GV006"
          />
        </FormField>

        <FormField label="Họ và tên" required error={errors.fullName}>
          <input
            type="text"
            value={values.fullName}
            onChange={(e) => setField('fullName', e.target.value)}
            placeholder="Nguyễn Văn A"
          />
        </FormField>

        <FormField label="Email" required error={errors.email}>
          <input
            type="email"
            value={values.email}
            onChange={(e) => setField('email', e.target.value)}
            placeholder="a.nv@example.edu.vn"
          />
        </FormField>

        <FormField
          label="Khoa/Bộ môn"
          required
          error={errors.department}
          hint="Chọn khoa đã có hoặc nhập tên mới"
        >
          <input
            type="text"
            list="lecturer-departments"
            value={values.department}
            onChange={(e) => setField('department', e.target.value)}
            placeholder="Công nghệ thông tin"
          />
          <datalist id="lecturer-departments">
            {departments.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 4: quản lý giảng viên.
export default function LecturersPage() {
  const toast = useToast()

  const [lecturers, setLecturers] = useState<Lecturer[]>([])
  const [departments, setDepartments] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  // Lọc theo cột Hiển thị: mặc định chỉ hiện mục đang hiện; chọn 'hidden' để xem mục đã ẩn.
  const [visibilityFilter, setVisibilityFilter] = useState('visible')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Lecturer | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<{ kind: 'hide' | 'show'; lecturer: Lecturer } | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Giảng viên (gồm cả hồ sơ đã ẩn) và danh sách khoa tải cùng lúc.
      const [lecturerList, departmentList] = await Promise.all([
        lecturersService.listAll(),
        lecturersService.departments(),
      ])
      setLecturers(lecturerList)
      setDepartments(departmentList)
    } catch (err) {
      setLecturers([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return lecturers.filter((lecturer) => {
      if (q) {
        const haystack = [lecturer.lecturerCode, lecturer.fullName, lecturer.email]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (departmentFilter && lecturer.department !== departmentFilter) return false
      if (visibilityFilter === 'hidden') {
        if (lecturer.isPublic === 1) return false
      } else if (lecturer.isPublic !== 1) return false
      return true
    })
  }, [lecturers, keyword, departmentFilter, visibilityFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(lecturer: Lecturer) {
    setEditing(lecturer)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: LecturerFormValues) {
    const lecturerCode = values.lecturerCode.trim()
    const email = values.email.trim()

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (lecturers.some((item) => item.lecturerCode.toLowerCase() === lecturerCode.toLowerCase())) {
      setFormError(`Mã giảng viên ${lecturerCode} đã tồn tại`)
      return
    }
    if (lecturers.some((item) => (item.email ?? '').toLowerCase() === email.toLowerCase())) {
      setFormError('Email đã được sử dụng')
      return
    }

    const payload: LecturerPayload = {
      lecturerCode,
      fullName: values.fullName.trim(),
      email,
      department: values.department.trim(),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await lecturersService.create(payload)
      toast.show('Đã thêm giảng viên', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: LecturerFormValues) {
    if (!editing) return
    const email = values.email.trim()

    if (
      lecturers.some(
        (item) => item.id !== editing.id && (item.email ?? '').toLowerCase() === email.toLowerCase(),
      )
    ) {
      setFormError('Email đã được sử dụng bởi giảng viên khác')
      return
    }

    const payload: LecturerPayload = {
      // BE giữ nguyên mã giảng viên khi sửa, chỉ cần gửi lại.
      lecturerCode: editing.lecturerCode,
      fullName: values.fullName.trim(),
      email,
      department: values.department.trim(),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await lecturersService.update(editing.id, payload)
      toast.show('Đã cập nhật giảng viên', 'success')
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
    const { kind, lecturer } = confirm
    setConfirming(true)
    try {
      if (kind === 'hide') {
        await lecturersService.remove(lecturer.id)
        toast.show('Đã ẩn giảng viên', 'success')
      } else {
        // Hiện lại: BE đổi is_public 0 -> 1 bằng API bật/tắt trạng thái hiển thị.
        await lecturersService.toggleStatus(lecturer.id)
        toast.show('Đã hiện lại giảng viên', 'success')
      }
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Lecturer>[] = [
    { key: 'lecturerCode', header: 'Mã GV', width: '110px' },
    { key: 'fullName', header: 'Họ và tên' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Khoa/Bộ môn' },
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
              onClick={() => setConfirm({ kind: hidden ? 'show' : 'hide', lecturer: row })}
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
          title: 'Ẩn giảng viên',
          message: `Ẩn hồ sơ của ${confirm.lecturer.fullName} (${confirm.lecturer.lecturerCode})? Hồ sơ không bị xoá khỏi hệ thống.`,
          confirmText: 'Ẩn giảng viên',
          danger: true,
        }
      : {
          title: 'Hiện lại giảng viên',
          message: `Hiện lại hồ sơ của ${confirm.lecturer.fullName} (${confirm.lecturer.lecturerCode})?`,
          confirmText: 'Hiện lại',
          danger: false,
        }
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý giảng viên</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm giảng viên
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
          placeholder="Tìm theo mã, họ tên, email"
          aria-label="Tìm giảng viên"
        />
        <select
          value={departmentFilter}
          onChange={(e) => {
            setDepartmentFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo khoa/bộ môn"
        >
          <option value="">Tất cả khoa/bộ môn</option>
          {departments.map((item) => (
            <option key={item} value={item}>
              {item}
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
          lecturers.length === 0 ? 'Chưa có giảng viên nào trong hệ thống' : 'Không có giảng viên khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <LecturerFormModal
        open={formOpen}
        editing={editing}
        departments={departments}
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
