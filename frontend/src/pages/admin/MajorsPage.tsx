import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { majorsService, type MajorPayload } from '../../services/majors.service'
import type { Major } from '../../types'
import { hasError, requiredError } from '../../utils/validation'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface MajorFormValues {
  majorCode: string
  majorName: string
  description: string
}

const EMPTY_FORM: MajorFormValues = {
  majorCode: '',
  majorName: '',
  description: '',
}

interface MajorFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa ngành này.
  editing: Major | null
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: MajorFormValues) => void
  onUpdate: (values: MajorFormValues) => void
}

// Một form dùng cho cả thêm và sửa ngành học.
function MajorFormModal({
  open,
  editing,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: MajorFormModalProps) {
  const [values, setValues] = useState<MajorFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        majorCode: editing.majorCode,
        majorName: editing.majorName ?? '',
        description: editing.description ?? '',
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof MajorFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    next.majorCode = requiredError(values.majorCode, 'Mã ngành')
    if (!next.majorCode && /\s/.test(values.majorCode.trim())) {
      next.majorCode = 'Mã ngành không được chứa khoảng trắng'
    }
    if (!next.majorCode && values.majorCode.trim().length > 20) {
      next.majorCode = 'Mã ngành tối đa 20 ký tự'
    }

    next.majorName = requiredError(values.majorName, 'Tên ngành')
    if (!next.majorName && values.majorName.trim().length > 100) {
      next.majorName = 'Tên ngành tối đa 100 ký tự'
    }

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

  return (
    <Modal
      open={open}
      title={editing ? 'Sửa ngành học' : 'Thêm ngành học'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm ngành học'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField label="Mã ngành" required error={errors.majorCode} hint="Ví dụ: N24DCCN">
          <input
            type="text"
            value={values.majorCode}
            onChange={(e) => setField('majorCode', e.target.value)}
            placeholder="CNTT"
          />
        </FormField>

        <FormField label="Tên ngành" required error={errors.majorName}>
          <input
            type="text"
            value={values.majorName}
            onChange={(e) => setField('majorName', e.target.value)}
            placeholder="Công nghệ thông tin"
          />
        </FormField>

        <FormField label="Mô tả" error={errors.description} hint="Không bắt buộc">
          <textarea
            rows={3}
            value={values.description}
            onChange={(e) => setField('description', e.target.value)}
            placeholder="Mô tả ngắn về ngành học"
          />
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 5: quản lý ngành học.
export default function MajorsPage() {
  const toast = useToast()

  const [majors, setMajors] = useState<Major[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  // Lọc theo cột Hiển thị: mặc định chỉ hiện mục đang hiện; chọn 'hidden' để xem mục đã ẩn.
  const [visibilityFilter, setVisibilityFilter] = useState('visible')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Major | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<{ kind: 'hide' | 'show'; major: Major } | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // API trả cả ngành đã ẩn để admin quản lý.
      const list = await majorsService.list()
      setMajors(list)
    } catch (err) {
      setMajors([])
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
    return majors.filter((major) => {
      if (q) {
        const haystack = [major.majorCode, major.majorName, major.description]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (visibilityFilter === 'hidden') {
        if (major.isPublic === 1) return false
      } else if (major.isPublic !== 1) return false
      return true
    })
  }, [majors, keyword, visibilityFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(major: Major) {
    setEditing(major)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: MajorFormValues) {
    const majorCode = values.majorCode.trim()

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (majors.some((item) => item.majorCode.toLowerCase() === majorCode.toLowerCase())) {
      setFormError(`Mã ngành ${majorCode} đã tồn tại`)
      return
    }

    const payload: MajorPayload = {
      majorCode,
      majorName: values.majorName.trim(),
      description: values.description.trim(),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await majorsService.create(payload)
      toast.show('Đã thêm ngành học', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: MajorFormValues) {
    if (!editing) return
    const majorCode = values.majorCode.trim()

    if (
      majors.some(
        (item) => item.id !== editing.id && item.majorCode.toLowerCase() === majorCode.toLowerCase(),
      )
    ) {
      setFormError(`Mã ngành ${majorCode} đã được ngành khác sử dụng`)
      return
    }

    const payload: MajorPayload = {
      majorCode,
      majorName: values.majorName.trim(),
      description: values.description.trim(),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await majorsService.update(editing.id, payload)
      toast.show('Đã cập nhật ngành học', 'success')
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
    const { kind, major } = confirm
    setConfirming(true)
    try {
      if (kind === 'hide') {
        // Xoá mềm: BE đổi is_public về 0, dữ liệu vẫn còn.
        await majorsService.remove(major.id)
        toast.show('Đã ẩn ngành học', 'success')
      } else {
        await majorsService.toggleStatus(major.id)
        toast.show('Đã hiện lại ngành học', 'success')
      }
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Major>[] = [
    { key: 'majorCode', header: 'Mã ngành', width: '120px' },
    { key: 'majorName', header: 'Tên ngành' },
    {
      key: 'description',
      header: 'Mô tả',
      render: (row) =>
        row.description ? row.description : <span style={{ color: '#94a3b8' }}>—</span>,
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
              onClick={() => setConfirm({ kind: hidden ? 'show' : 'hide', major: row })}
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
          title: 'Ẩn ngành học',
          message: `Ẩn ngành ${confirm.major.majorName} (${confirm.major.majorCode})? Ngành không bị xoá khỏi hệ thống.`,
          confirmText: 'Ẩn ngành học',
          danger: true,
        }
      : {
          title: 'Hiện lại ngành học',
          message: `Hiện lại ngành ${confirm.major.majorName} (${confirm.major.majorCode})?`,
          confirmText: 'Hiện lại',
          danger: false,
        }
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý ngành học</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm ngành học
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
          placeholder="Tìm theo mã, tên ngành, mô tả"
          aria-label="Tìm ngành học"
        />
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
          majors.length === 0 ? 'Chưa có ngành học nào trong hệ thống' : 'Không có ngành học khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <MajorFormModal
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
