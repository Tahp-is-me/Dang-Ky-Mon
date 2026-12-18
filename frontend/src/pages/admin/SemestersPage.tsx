import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import { DateInput, DateTimeInput } from '../../components/ui/DateInput'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { semestersService, type SemesterPayload } from '../../services/semesters.service'
import type { Semester } from '../../types'
import { formatDate, formatDateTime, hasError, requiredError, toInputDateTime } from '../../utils/validation'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface SemesterFormValues {
  semesterCode: string
  semesterName: string
  startDate: string
  endDate: string
  registrationStart: string
  registrationEnd: string
  isActive: boolean
}

const EMPTY_FORM: SemesterFormValues = {
  semesterCode: '',
  semesterName: '',
  startDate: '',
  endDate: '',
  registrationStart: '',
  registrationEnd: '',
  isActive: false,
}

// Lấy phần ngày của chuỗi ISO để đưa vào input type=date.
function toInputDate(value?: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
}

interface SemesterFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa học kỳ này.
  editing: Semester | null
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: SemesterFormValues) => void
  onUpdate: (values: SemesterFormValues) => void
}

// Một form dùng cho cả thêm và sửa.
function SemesterFormModal({
  open,
  editing,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: SemesterFormModalProps) {
  const [values, setValues] = useState<SemesterFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        semesterCode: editing.semesterCode,
        semesterName: editing.semesterName ?? '',
        startDate: toInputDate(editing.startDate),
        endDate: toInputDate(editing.endDate),
        registrationStart: toInputDateTime(editing.registrationStart),
        registrationEnd: toInputDateTime(editing.registrationEnd),
        isActive: editing.isActive === 1,
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof SemesterFormValues, value: string | boolean) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE, cùng quy tắc với backend.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    next.semesterCode = requiredError(values.semesterCode, 'Mã học kỳ')
    if (!next.semesterCode && /\s/.test(values.semesterCode.trim())) {
      next.semesterCode = 'Mã học kỳ không được chứa khoảng trắng'
    }
    if (!next.semesterCode && values.semesterCode.trim().length > 50) {
      next.semesterCode = 'Mã học kỳ tối đa 50 ký tự'
    }

    next.semesterName = requiredError(values.semesterName, 'Tên học kỳ')
    if (!next.semesterName && values.semesterName.trim().length > 100) {
      next.semesterName = 'Tên học kỳ tối đa 100 ký tự'
    }

    next.startDate = requiredError(values.startDate, 'Ngày bắt đầu')
    next.endDate = requiredError(values.endDate, 'Ngày kết thúc')
    if (!next.startDate && !next.endDate && values.endDate <= values.startDate) {
      next.endDate = 'Ngày kết thúc phải sau ngày bắt đầu'
    }

    // BE bắt buộc nhập đủ cả hai mốc hoặc để trống cả hai.
    const hasRegStart = Boolean(values.registrationStart)
    const hasRegEnd = Boolean(values.registrationEnd)
    if (hasRegStart !== hasRegEnd) {
      const message = 'Phải nhập đầy đủ cả thời gian mở và đóng đăng ký'
      if (!hasRegStart) next.registrationStart = message
      else next.registrationEnd = message
    }
    if (hasRegStart && hasRegEnd) {
      if (values.registrationEnd <= values.registrationStart) {
        next.registrationEnd = 'Thời gian đóng đăng ký phải sau thời gian mở đăng ký'
      } else if (values.endDate && values.registrationEnd.slice(0, 10) > values.endDate) {
        next.registrationEnd = 'Thời gian đóng đăng ký không được vượt quá ngày kết thúc học kỳ'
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

  return (
    <Modal
      open={open}
      title={editing ? 'Sửa học kỳ' : 'Thêm học kỳ'}
      onClose={onClose}
      width={660}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm học kỳ'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField label="Mã học kỳ" required error={errors.semesterCode} hint="Ví dụ: HK1_2026_2027">
          <input
            type="text"
            value={values.semesterCode}
            onChange={(e) => setField('semesterCode', e.target.value)}
            placeholder="HK1_2026_2027"
          />
        </FormField>

        <FormField label="Tên học kỳ" required error={errors.semesterName}>
          <input
            type="text"
            value={values.semesterName}
            onChange={(e) => setField('semesterName', e.target.value)}
            placeholder="Học kỳ 1 năm học 2026-2027"
          />
        </FormField>

        <FormField label="Ngày bắt đầu" required error={errors.startDate} hint="Dạng ngày/tháng/năm">
          <DateInput value={values.startDate} onChange={(value) => setField('startDate', value)} />
        </FormField>

        <FormField label="Ngày kết thúc" required error={errors.endDate} hint="Dạng ngày/tháng/năm">
          <DateInput value={values.endDate} onChange={(value) => setField('endDate', value)} />
        </FormField>

        <FormField
          label="Mở đăng ký tín chỉ"
          error={errors.registrationStart}
          hint="Dạng ngày/tháng/năm giờ:phút (24 giờ). Không bắt buộc, nhưng phải nhập cùng với giờ đóng"
        >
          <DateTimeInput
            value={values.registrationStart}
            onChange={(value) => setField('registrationStart', value)}
          />
        </FormField>

        <FormField label="Đóng đăng ký tín chỉ" error={errors.registrationEnd}>
          <DateTimeInput
            value={values.registrationEnd}
            onChange={(value) => setField('registrationEnd', value)}
          />
        </FormField>

        <div className="full">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={values.isActive}
              style={{ width: 'auto' }}
              onChange={(e) => setField('isActive', e.target.checked)}
            />
            Đặt làm học kỳ hiện hành
          </label>
          <p className="field-hint" style={{ margin: '6px 0 0' }}>
            Hệ thống chỉ có một học kỳ hiện hành. Khi bật, các học kỳ khác tự tắt.
          </p>
        </div>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

type ConfirmKind = 'hide' | 'show' | 'activate'

// Trang 8: quản lý học kỳ.
export default function SemestersPage() {
  const toast = useToast()

  const [semesters, setSemesters] = useState<Semester[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  // Lọc theo cột Hiển thị: mặc định chỉ hiện mục đang hiện; chọn 'hidden' để xem mục đã ẩn.
  const [visibilityFilter, setVisibilityFilter] = useState('visible')
  // Lọc theo học kỳ hiện hành: '' = tất cả, 'active' = hiện hành, 'inactive' = không.
  const [activeFilter, setActiveFilter] = useState('')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Semester | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; semester: Semester } | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // GET /admin/semesters trả cả học kỳ đã ẩn, mới nhất lên đầu.
      const data = await semestersService.list()
      setSemesters(data)
    } catch (err) {
      setSemesters([])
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
    return semesters.filter((semester) => {
      if (q) {
        const haystack = [semester.semesterCode, semester.semesterName].filter(Boolean).join(' ').toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (visibilityFilter === 'hidden') {
        if (semester.isPublic === 1) return false
      } else if (semester.isPublic !== 1) return false
      if (activeFilter === 'active' && semester.isActive !== 1) return false
      if (activeFilter === 'inactive' && semester.isActive === 1) return false
      return true
    })
  }, [semesters, keyword, visibilityFilter, activeFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(semester: Semester) {
    setEditing(semester)
    setFormError(null)
    setFormOpen(true)
  }

  // Chuỗi rỗng -> null để BE hiểu là "không nhập khung giờ đăng ký".
  function buildPayload(values: SemesterFormValues): SemesterPayload {
    return {
      semesterCode: values.semesterCode.trim(),
      semesterName: values.semesterName.trim(),
      startDate: values.startDate,
      endDate: values.endDate,
      registrationStart: values.registrationStart || null,
      registrationEnd: values.registrationEnd || null,
      isActive: values.isActive ? 1 : 0,
    }
  }

  async function handleCreate(values: SemesterFormValues) {
    const semesterCode = values.semesterCode.trim()

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (semesters.some((item) => item.semesterCode.toLowerCase() === semesterCode.toLowerCase())) {
      setFormError(`Mã học kỳ ${semesterCode} đã tồn tại`)
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await semestersService.create(buildPayload(values))
      toast.show('Đã thêm học kỳ', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: SemesterFormValues) {
    if (!editing) return
    const semesterCode = values.semesterCode.trim()

    if (
      semesters.some(
        (item) => item.id !== editing.id && item.semesterCode.toLowerCase() === semesterCode.toLowerCase(),
      )
    ) {
      setFormError(`Mã học kỳ ${semesterCode} đã được dùng bởi học kỳ khác`)
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await semestersService.update(editing.id, buildPayload(values))
      toast.show('Đã cập nhật học kỳ', 'success')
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
    const { kind, semester } = confirm
    setConfirming(true)
    try {
      if (kind === 'hide') {
        // Xoá mềm: BE đổi is_public về 0.
        await semestersService.remove(semester.id)
        toast.show('Đã ẩn học kỳ', 'success')
      } else if (kind === 'show') {
        await semestersService.toggleStatus(semester.id)
        toast.show('Đã hiện lại học kỳ', 'success')
      } else {
        // Kích hoạt học kỳ này; BE tự tắt các học kỳ khác.
        await semestersService.activate(semester.id)
        toast.show('Đã kích hoạt học kỳ hiện hành', 'success')
      }
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Semester>[] = [
    { key: 'semesterCode', header: 'Mã HK', width: '110px' },
    { key: 'semesterName', header: 'Tên học kỳ' },
    {
      key: 'startDate',
      header: 'Bắt đầu',
      width: '105px',
      render: (row) => formatDate(row.startDate),
    },
    {
      key: 'endDate',
      header: 'Kết thúc',
      width: '105px',
      render: (row) => formatDate(row.endDate),
    },
    {
      key: 'registration',
      header: 'Đăng ký tín chỉ',
      render: (row) => {
        if (!row.registrationStart || !row.registrationEnd) {
          return <span style={{ color: '#94a3b8' }}>Chưa đặt</span>
        }
        return (
          <div>
            <div>
              {formatDateTime(row.registrationStart)} - {formatDateTime(row.registrationEnd)}
            </div>
            {row.registrationOpen ? (
              <span className="badge badge-ok">Đang mở</span>
            ) : (
              <span className="badge badge-off">Đã đóng</span>
            )}
          </div>
        )
      },
    },
    {
      key: 'isActive',
      header: 'Hiện hành',
      width: '100px',
      render: (row) =>
        row.isActive === 1 ? (
          <span className="badge badge-ok">Đang dùng</span>
        ) : (
          <span className="badge badge-off">Không</span>
        ),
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
      width: '210px',
      render: (row) => {
        const hidden = row.isPublic !== 1
        const active = row.isActive === 1
        return (
          <div className="row-actions">
            <button type="button" className="btn btn-sm" onClick={() => openEdit(row)}>
              Sửa
            </button>
            <button
              type="button"
              className="btn btn-sm"
              // Học kỳ hiện hành không ẩn được; học kỳ đã ẩn chỉ hiện lại được.
              disabled={active && !hidden}
              onClick={() => setConfirm({ kind: hidden ? 'show' : 'hide', semester: row })}
            >
              {hidden ? 'Hiện' : 'Ẩn'}
            </button>
            {!active && !hidden && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setConfirm({ kind: 'activate', semester: row })}
              >
                Kích hoạt
              </button>
            )}
          </div>
        )
      },
    },
  ]

  const confirmText = confirm
    ? confirm.kind === 'hide'
      ? {
          title: 'Ẩn học kỳ',
          message: `Ẩn học kỳ ${confirm.semester.semesterName} (${confirm.semester.semesterCode})? Học kỳ không bị xoá khỏi hệ thống.`,
          confirmText: 'Ẩn học kỳ',
          danger: true,
        }
      : confirm.kind === 'show'
        ? {
            title: 'Hiện lại học kỳ',
            message: `Hiện lại học kỳ ${confirm.semester.semesterName} (${confirm.semester.semesterCode})?`,
            confirmText: 'Hiện lại',
            danger: false,
          }
        : {
            title: 'Kích hoạt học kỳ',
            message: `Đặt ${confirm.semester.semesterName} (${confirm.semester.semesterCode}) làm học kỳ hiện hành? Học kỳ hiện hành cũ sẽ tự tắt.`,
            confirmText: 'Kích hoạt',
            danger: false,
          }
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý học kỳ</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm học kỳ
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
          placeholder="Tìm theo mã, tên học kỳ"
          aria-label="Tìm học kỳ"
        />
        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo học kỳ hiện hành"
        >
          <option value="">Tất cả học kỳ</option>
          <option value="active">Đang hiện hành</option>
          <option value="inactive">Không hiện hành</option>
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
          semesters.length === 0 ? 'Chưa có học kỳ nào trong hệ thống' : 'Không có học kỳ khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <SemesterFormModal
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
