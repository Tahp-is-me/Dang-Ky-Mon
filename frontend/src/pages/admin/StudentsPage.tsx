import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { studentsService } from '../../services/students.service'
import { usersService } from '../../services/users.service'
import { majorsService } from '../../services/majors.service'
import type { Major, Student, UserAccount } from '../../types'
import { ACADEMIC_STATUS_OPTIONS, academicStatusLabel } from '../../config/studentOptions'
import { emailError, formatDateTime, hasError, phoneError, requiredError } from '../../utils/validation'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface StudentFormValues {
  studentCode: string
  fullName: string
  email: string
  phone: string
  majorId: string
  academicStatus: string
}

const EMPTY_FORM: StudentFormValues = {
  studentCode: '',
  fullName: '',
  email: '',
  phone: '',
  majorId: '',
  academicStatus: 'studying',
}

interface StudentFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa sinh viên này.
  editing: Student | null
  majors: Major[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: StudentFormValues) => void
  onUpdate: (values: StudentFormValues) => void
}

// Một form dùng cho cả thêm và sửa.
// BE chỉ cho sửa ngành và trạng thái học tập, nên khi sửa các ô thông tin cá nhân bị khoá.
function StudentFormModal({
  open,
  editing,
  majors,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: StudentFormModalProps) {
  const [values, setValues] = useState<StudentFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      const major = majors.find((item) => item.majorCode === editing.majorCode)
      setValues({
        studentCode: editing.studentCode,
        fullName: editing.fullName ?? '',
        email: editing.email ?? '',
        phone: editing.phone ?? '',
        majorId: major ? String(major.id) : '',
        academicStatus: editing.academicStatus ?? 'studying',
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing, majors])

  function setField(key: keyof StudentFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}
    if (!editing) {
      next.studentCode = requiredError(values.studentCode, 'Mã sinh viên')
      if (!next.studentCode && /\s/.test(values.studentCode.trim())) {
        next.studentCode = 'Mã sinh viên không được chứa khoảng trắng'
      }
      next.fullName = requiredError(values.fullName, 'Họ và tên')
      next.email = emailError(values.email)
      next.phone = phoneError(values.phone)
    }
    next.majorId = requiredError(values.majorId, 'Ngành học')
    next.academicStatus = requiredError(values.academicStatus, 'Trạng thái học tập')
    setErrors(next)
    return !hasError(next)
  }

  function handleSubmit() {
    if (!validate()) return
    if (editing) onUpdate(values)
    else onCreate(values)
  }

  const dailyInfoLocked = Boolean(editing)

  return (
    <Modal
      open={open}
      title={editing ? 'Sửa sinh viên' : 'Thêm sinh viên'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm sinh viên'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      {dailyInfoLocked && (
        <p className="field-hint" style={{ marginTop: 0 }}>
          Hệ thống chỉ cho sửa ngành học và trạng thái học tập. Thông tin cá nhân do backend quản lý.
        </p>
      )}

      <div className="form-grid">
        <FormField
          label="Mã sinh viên"
          required
          error={errors.studentCode}
          hint="Mã sinh viên là tên đăng nhập. Mật khẩu mặc định khi tạo tài khoản: 123456"
        >
          <input
            type="text"
            value={values.studentCode}
            disabled={dailyInfoLocked}
            onChange={(e) => setField('studentCode', e.target.value)}
            placeholder="SV2026006"
          />
        </FormField>

        <FormField label="Họ và tên" required error={errors.fullName}>
          <input
            type="text"
            value={values.fullName}
            disabled={dailyInfoLocked}
            onChange={(e) => setField('fullName', e.target.value)}
            placeholder="Nguyễn Văn A"
          />
        </FormField>

        <FormField label="Email" required error={errors.email}>
          <input
            type="email"
            value={values.email}
            disabled={dailyInfoLocked}
            onChange={(e) => setField('email', e.target.value)}
            placeholder="a.nv@example.edu.vn"
          />
        </FormField>

        <FormField label="Số điện thoại" required error={errors.phone} hint="10 chữ số, bắt đầu bằng 0">
          <input
            type="text"
            inputMode="numeric"
            value={values.phone}
            disabled={dailyInfoLocked}
            onChange={(e) => setField('phone', e.target.value)}
            placeholder="0900000007"
          />
        </FormField>

        <FormField label="Ngành học" required error={errors.majorId}>
          <select value={values.majorId} onChange={(e) => setField('majorId', e.target.value)}>
            <option value="">-- Chọn ngành --</option>
            {majors.map((major) => (
              <option key={major.id} value={major.id}>
                {major.majorCode} - {major.majorName}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Trạng thái học tập"
          required
          error={errors.academicStatus}
          hint={editing ? undefined : 'Sinh viên mới luôn ở trạng thái Đang học'}
        >
          <select
            value={values.academicStatus}
            disabled={!editing}
            onChange={(e) => setField('academicStatus', e.target.value)}
          >
            {ACADEMIC_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>
    </Modal>
  )
}

interface StudentAccountModalProps {
  open: boolean
  student: Student | null
  user: UserAccount | undefined
  onClose: () => void
  onToggleLock: (student: Student, locked: boolean) => void
}

// Xem tài khoản của sinh viên và khoá/mở khoá.
function StudentAccountModal({ open, student, user, onClose, onToggleLock }: StudentAccountModalProps) {
  if (!student) return null
  const locked = user?.status === 'locked'
  return (
    <Modal
      open={open}
      title="Tài khoản sinh viên"
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Đóng
          </button>
          {user && (
            <button
              type="button"
              className={locked ? 'btn btn-primary' : 'btn btn-danger'}
              onClick={() => onToggleLock(student, locked)}
            >
              {locked ? 'Mở khoá tài khoản' : 'Khoá tài khoản'}
            </button>
          )}
        </>
      }
    >
      {!user ? (
        <div className="alert alert-error">Không tìm thấy tài khoản của sinh viên này.</div>
      ) : (
        <>
          <div className="kv-grid">
            <div className="kv">
              <span>Tên đăng nhập (Mã SV)</span>
              <strong>{user.username}</strong>
            </div>
            <div className="kv">
              <span>Vai trò</span>
              <strong>Sinh viên</strong>
            </div>
            <div className="kv">
              <span>Trạng thái tài khoản</span>
              <strong>{locked ? 'Đã khoá' : 'Hoạt động'}</strong>
            </div>
            <div className="kv">
              <span>Họ và tên</span>
              <strong>{user.fullName}</strong>
            </div>
            <div className="kv">
              <span>Email</span>
              <strong>{user.email || '—'}</strong>
            </div>
            <div className="kv">
              <span>Số điện thoại</span>
              <strong>{user.phone || '—'}</strong>
            </div>
            <div className="kv">
              <span>Đăng nhập gần nhất</span>
              <strong>{user.lastLogin ? formatDateTime(user.lastLogin) : 'Chưa đăng nhập'}</strong>
            </div>
            <div className="kv">
              <span>Ngày tạo tài khoản</span>
              <strong>{user.createdAt ? formatDateTime(user.createdAt) : '—'}</strong>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 3: quản lý sinh viên.
export default function StudentsPage() {
  const toast = useToast()

  const [students, setStudents] = useState<Student[]>([])
  const [users, setUsers] = useState<UserAccount[]>([])
  const [majors, setMajors] = useState<Major[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [majorFilter, setMajorFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  // Lọc theo cột Hiển thị: mặc định chỉ hiện mục đang hiện; chọn 'hidden' để xem mục đã ẩn.
  const [visibilityFilter, setVisibilityFilter] = useState('visible')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<{ kind: 'lock' | 'unlock' | 'hide' | 'show'; student: Student } | null>(
    null,
  )
  const [confirming, setConfirming] = useState(false)
  // Sinh viên đang mở hộp thoại tài khoản.
  const [accountStudent, setAccountStudent] = useState<Student | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Sinh viên, tài khoản và ngành tải cùng lúc.
      // Danh sách tài khoản dùng để lấy user_id khi khoá/mở khoá tài khoản.
      const [studentList, userList, majorList] = await Promise.all([
        studentsService.list(),
        usersService.list(),
        majorsService.list(),
      ])
      setStudents(studentList)
      setUsers(userList)
      setMajors(majorList)
    } catch (err) {
      setStudents([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Tìm tài khoản của sinh viên: username trùng mã sinh viên.
  function userOf(student: Student): UserAccount | undefined {
    return users.find((user) => user.username === student.studentCode)
  }

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return students.filter((student) => {
      if (q) {
        const haystack = [student.studentCode, student.fullName, student.email, student.phone]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (majorFilter && student.majorCode !== majorFilter) return false
      if (statusFilter && student.academicStatus !== statusFilter) return false
      if (visibilityFilter === 'hidden') {
        if (student.isPublic === 1) return false
      } else if (student.isPublic !== 1) return false
      return true
    })
  }, [students, keyword, majorFilter, statusFilter, visibilityFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(student: Student) {
    setEditing(student)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: StudentFormValues) {
    const studentCode = values.studentCode.trim()
    const email = values.email.trim()
    const phone = values.phone.trim()

    // Kiểm tra trùng trước khi gọi API: BE trả lỗi 500 nhưng không kèm câu thông báo.
    if (students.some((item) => item.studentCode.toLowerCase() === studentCode.toLowerCase())) {
      setFormError(`Mã sinh viên ${studentCode} đã tồn tại`)
      return
    }
    if (users.some((user) => (user.email ?? '').toLowerCase() === email.toLowerCase())) {
      setFormError('Email đã được sử dụng')
      return
    }
    if (users.some((user) => (user.phone ?? '') === phone)) {
      setFormError('Số điện thoại đã được sử dụng')
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      const result = await studentsService.create({
        studentCode,
        fullName: values.fullName.trim(),
        email,
        phone,
        majorId: Number(values.majorId),
      })
      toast.show(`${result.message} Tài khoản: ${result.username}, mật khẩu: ${result.defaultPassword}`, 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: StudentFormValues) {
    if (!editing) return
    setSubmitting(true)
    setFormError(null)
    try {
      await studentsService.update(editing.id, Number(values.majorId), values.academicStatus)
      toast.show('Đã cập nhật sinh viên', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  function askConfirm(kind: 'lock' | 'unlock' | 'hide' | 'show', student: Student) {
    setConfirm({ kind, student })
  }

  async function handleConfirm() {
    if (!confirm) return
    const { kind, student } = confirm
    setConfirming(true)
    try {
      if (kind === 'lock' || kind === 'unlock') {
        const user = userOf(student)
        if (!user) {
          toast.show('Không tìm thấy tài khoản của sinh viên này', 'error')
          return
        }
        await usersService.updateStatus(user.id, kind === 'lock' ? 'locked' : 'active')
        toast.show(kind === 'lock' ? 'Đã khoá tài khoản sinh viên' : 'Đã mở khoá tài khoản sinh viên', 'success')
      } else if (kind === 'hide') {
        await studentsService.softDelete(student.id)
        toast.show('Đã ẩn sinh viên', 'success')
      } else {
        // Hiện lại: BE đổi is_public 0 -> 1 bằng API bật/tắt trạng thái hiển thị.
        await studentsService.toggleStatus(student.id)
        toast.show('Đã hiện lại sinh viên', 'success')
      }
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Student>[] = [
    { key: 'studentCode', header: 'Mã SV', width: '110px' },
    { key: 'fullName', header: 'Họ và tên' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Điện thoại', width: '110px' },
    {
      key: 'major',
      header: 'Ngành học',
      render: (row) => (row.majorCode ? `${row.majorCode} - ${row.majorName}` : '—'),
    },
    {
      key: 'academicStatus',
      header: 'Học tập',
      width: '110px',
      render: (row) => <span className="badge badge-info">{academicStatusLabel(row.academicStatus)}</span>,
    },
    {
      key: 'userStatus',
      header: 'Tài khoản',
      width: '110px',
      render: (row) => {
        const locked = row.userStatus === 'locked'
        return (
          <span className={locked ? 'badge badge-off' : 'badge badge-ok'}>{locked ? 'Đã khoá' : 'Hoạt động'}</span>
        )
      },
    },
    {
      key: 'isPublic',
      header: 'Hiển thị',
      width: '90px',
      render: (row) => (row.isPublic === 1 ? 'Đang hiện' : 'Đã ẩn'),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '290px',
      render: (row) => {
        const locked = row.userStatus === 'locked'
        const hidden = row.isPublic !== 1
        return (
          <div className="row-actions">
            <button type="button" className="btn btn-sm" onClick={() => openEdit(row)}>
              Sửa
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setAccountStudent(row)}>
              Tài khoản
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => askConfirm(locked ? 'unlock' : 'lock', row)}
            >
              {locked ? 'Mở khoá' : 'Khoá'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => askConfirm(hidden ? 'show' : 'hide', row)}
            >
              {hidden ? 'Hiện' : 'Ẩn'}
            </button>
          </div>
        )
      },
    },
  ]

  const confirmText = confirm
    ? {
        lock: {
          title: 'Khoá tài khoản sinh viên',
          message: `Khoá tài khoản của ${confirm.student.fullName} (${confirm.student.studentCode})? Sinh viên sẽ không đăng nhập được.`,
          confirmText: 'Khoá tài khoản',
          danger: true,
        },
        unlock: {
          title: 'Mở khoá tài khoản sinh viên',
          message: `Mở khoá tài khoản của ${confirm.student.fullName} (${confirm.student.studentCode})?`,
          confirmText: 'Mở khoá',
          danger: false,
        },
        hide: {
          title: 'Ẩn sinh viên',
          message: `Ẩn hồ sơ của ${confirm.student.fullName} (${confirm.student.studentCode})? Hồ sơ không bị xoá khỏi hệ thống.`,
          confirmText: 'Ẩn sinh viên',
          danger: true,
        },
        show: {
          title: 'Hiện lại sinh viên',
          message: `Hiện lại hồ sơ của ${confirm.student.fullName} (${confirm.student.studentCode})?`,
          confirmText: 'Hiện lại',
          danger: false,
        },
      }[confirm.kind]
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý sinh viên</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm sinh viên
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
          placeholder="Tìm theo mã, họ tên, email, điện thoại"
          aria-label="Tìm sinh viên"
        />
        <select
          value={majorFilter}
          onChange={(e) => {
            setMajorFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo ngành"
        >
          <option value="">Tất cả ngành</option>
          {majors.map((major) => (
            <option key={major.id} value={major.majorCode}>
              {major.majorCode} - {major.majorName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo trạng thái học tập"
        >
          <option value="">Tất cả trạng thái</option>
          {ACADEMIC_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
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
          students.length === 0 ? 'Chưa có sinh viên nào trong hệ thống' : 'Không có sinh viên khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <StudentFormModal
        open={formOpen}
        editing={editing}
        majors={majors}
        submitting={submitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(values) => void handleCreate(values)}
        onUpdate={(values) => void handleUpdate(values)}
      />

      <StudentAccountModal
        open={accountStudent !== null}
        student={accountStudent}
        user={accountStudent ? userOf(accountStudent) : undefined}
        onClose={() => setAccountStudent(null)}
        onToggleLock={(student, locked) => {
          setAccountStudent(null)
          askConfirm(locked ? 'unlock' : 'lock', student)
        }}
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
