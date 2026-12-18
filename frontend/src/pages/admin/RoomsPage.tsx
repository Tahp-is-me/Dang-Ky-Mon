import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { roomsService, type RoomPayload } from '../../services/rooms.service'
import type { Room } from '../../types'
import { hasError, positiveIntError, requiredError } from '../../utils/validation'

// Giá trị của form dùng chung cho cả thêm và sửa.
interface RoomFormValues {
  roomCode: string
  roomName: string
  building: string
  capacity: string
}

const EMPTY_FORM: RoomFormValues = {
  roomCode: '',
  roomName: '',
  building: '',
  capacity: '',
}

interface RoomFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa phòng này.
  editing: Room | null
  // Gợi ý tòa nhà đã có để nhập nhanh.
  buildings: string[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: RoomFormValues) => void
  onUpdate: (values: RoomFormValues) => void
}

// Một form dùng cho cả thêm và sửa phòng học.
function RoomFormModal({
  open,
  editing,
  buildings,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: RoomFormModalProps) {
  const [values, setValues] = useState<RoomFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        roomCode: editing.roomCode,
        roomName: editing.roomName ?? '',
        building: editing.building ?? '',
        capacity: String(editing.capacity ?? ''),
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof RoomFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE, cùng quy tắc với backend.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    next.roomCode = requiredError(values.roomCode, 'Mã phòng học')
    if (!next.roomCode && /\s/.test(values.roomCode.trim())) {
      next.roomCode = 'Mã phòng học không được chứa khoảng trắng'
    }
    if (!next.roomCode && values.roomCode.trim().length > 50) {
      next.roomCode = 'Mã phòng học tối đa 50 ký tự'
    }

    next.roomName = requiredError(values.roomName, 'Tên phòng học')
    if (!next.roomName && values.roomName.trim().length > 100) {
      next.roomName = 'Tên phòng học tối đa 100 ký tự'
    }

    next.building = requiredError(values.building, 'Tòa nhà/Cơ sở')
    if (!next.building && values.building.trim().length > 100) {
      next.building = 'Tòa nhà/Cơ sở tối đa 100 ký tự'
    }

    next.capacity = positiveIntError(values.capacity, 'Sức chứa')
    if (!next.capacity) {
      const n = Number(values.capacity)
      if (!Number.isInteger(n) || n < 1) next.capacity = 'Sức chứa phải lớn hơn 0'
      else if (n > 1000) next.capacity = 'Sức chứa không được vượt quá 1000'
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
      title={editing ? 'Sửa phòng học' : 'Thêm phòng học'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm phòng học'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField label="Mã phòng học" required error={errors.roomCode} hint="Ví dụ: A101">
          <input
            type="text"
            value={values.roomCode}
            onChange={(e) => setField('roomCode', e.target.value)}
            placeholder="A101"
          />
        </FormField>

        <FormField label="Tên phòng học" required error={errors.roomName}>
          <input
            type="text"
            value={values.roomName}
            onChange={(e) => setField('roomName', e.target.value)}
            placeholder="Phòng A101"
          />
        </FormField>

        <FormField label="Tòa nhà/Cơ sở" required error={errors.building} hint="Chọn tòa nhà đã có hoặc nhập mới">
          <input
            type="text"
            list="room-buildings"
            value={values.building}
            onChange={(e) => setField('building', e.target.value)}
            placeholder="Nhà A"
          />
          <datalist id="room-buildings">
            {buildings.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </FormField>

        <FormField label="Sức chứa" required error={errors.capacity} hint="Số chỗ ngồi, lớn hơn 0">
          <input
            type="number"
            min={1}
            step={1}
            value={values.capacity}
            onChange={(e) => setField('capacity', e.target.value)}
            placeholder="40"
          />
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 9: quản lý phòng học.
export default function RoomsPage() {
  const toast = useToast()

  const [rooms, setRooms] = useState<Room[]>([])
  const [buildingOptions, setBuildingOptions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('')
  // Lọc theo cột Hiển thị: mặc định chỉ hiện mục đang hiện; chọn 'hidden' để xem mục đã ẩn.
  const [visibilityFilter, setVisibilityFilter] = useState('visible')
  const [minCapacity, setMinCapacity] = useState('')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<{ kind: 'hide' | 'show'; room: Room } | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Dùng /search để lấy cả phòng đã ẩn (GET /admin/rooms chỉ trả phòng đang hiện).
      const rows = await roomsService.searchAll()
      setRooms(rows)
    } catch (err) {
      setRooms([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Danh sách tòa nhà để lọc; lỗi không chặn bảng nên bỏ qua.
  useEffect(() => {
    let alive = true
    roomsService
      .buildings()
      .then((list) => {
        if (alive) setBuildingOptions(list)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  // Gộp tòa nhà lấy từ API với tòa nhà đang có trong danh sách.
  const buildings = useMemo(() => {
    const all = new Set<string>(buildingOptions)
    rooms.forEach((room) => {
      if (room.building) all.add(room.building)
    })
    return Array.from(all).sort((a, b) => a.localeCompare(b, 'vi'))
  }, [buildingOptions, rooms])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const min = minCapacity.trim() ? Number(minCapacity) : null
    return rooms.filter((room) => {
      if (q) {
        const haystack = [room.roomCode, room.roomName, room.building].filter(Boolean).join(' ').toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (buildingFilter && room.building !== buildingFilter) return false
      if (visibilityFilter === 'hidden') {
        if (room.isPublic === 1) return false
      } else if (room.isPublic !== 1) return false
      if (min !== null && Number.isFinite(min) && room.capacity < min) return false
      return true
    })
  }, [rooms, keyword, buildingFilter, visibilityFilter, minCapacity])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(room: Room) {
    setEditing(room)
    setFormError(null)
    setFormOpen(true)
  }

  function buildPayload(values: RoomFormValues): RoomPayload {
    return {
      roomCode: values.roomCode.trim(),
      roomName: values.roomName.trim(),
      building: values.building.trim(),
      capacity: Number(values.capacity),
    }
  }

  async function handleCreate(values: RoomFormValues) {
    const roomCode = values.roomCode.trim()

    // Kiểm tra trùng trước khi gọi API để có câu lỗi rõ ràng.
    if (rooms.some((item) => item.roomCode.toLowerCase() === roomCode.toLowerCase())) {
      setFormError(`Mã phòng học ${roomCode} đã tồn tại`)
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await roomsService.create(buildPayload(values))
      toast.show('Đã thêm phòng học', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(values: RoomFormValues) {
    if (!editing) return
    const roomCode = values.roomCode.trim()

    if (
      rooms.some((item) => item.id !== editing.id && item.roomCode.toLowerCase() === roomCode.toLowerCase())
    ) {
      setFormError(`Mã phòng học ${roomCode} đã được dùng bởi phòng khác`)
      return
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await roomsService.update(editing.id, buildPayload(values))
      toast.show('Đã cập nhật phòng học', 'success')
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
    const { kind, room } = confirm
    setConfirming(true)
    try {
      if (kind === 'hide') {
        // BE chỉ đặt is_public = 0, dữ liệu vẫn còn.
        await roomsService.remove(room.id)
        toast.show('Đã ẩn phòng học', 'success')
      } else {
        await roomsService.toggleStatus(room.id)
        toast.show('Đã hiện lại phòng học', 'success')
      }
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Room>[] = [
    { key: 'roomCode', header: 'Mã phòng', width: '110px' },
    { key: 'roomName', header: 'Tên phòng' },
    { key: 'building', header: 'Tòa nhà', width: '150px' },
    {
      key: 'capacity',
      header: 'Sức chứa',
      width: '100px',
      align: 'center',
      render: (row) => `${row.capacity} chỗ`,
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
              onClick={() => setConfirm({ kind: hidden ? 'show' : 'hide', room: row })}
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
          title: 'Ẩn phòng học',
          message: `Ẩn phòng ${confirm.room.roomName} (${confirm.room.roomCode})? Phòng không bị xoá khỏi hệ thống.`,
          confirmText: 'Ẩn phòng học',
          danger: true,
        }
      : {
          title: 'Hiện lại phòng học',
          message: `Hiện lại phòng ${confirm.room.roomName} (${confirm.room.roomCode})?`,
          confirmText: 'Hiện lại',
          danger: false,
        }
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý phòng học</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm phòng học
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
          placeholder="Tìm theo mã, tên phòng, tòa nhà"
          aria-label="Tìm phòng học"
        />
        <select
          value={buildingFilter}
          onChange={(e) => {
            setBuildingFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo tòa nhà"
        >
          <option value="">Tất cả tòa nhà</option>
          {buildings.map((item) => (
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
        <input
          type="number"
          min={1}
          step={1}
          value={minCapacity}
          onChange={(e) => {
            setMinCapacity(e.target.value)
            setPage(0)
          }}
          placeholder="Sức chứa từ..."
          aria-label="Lọc theo sức chứa tối thiểu"
          style={{ maxWidth: 160 }}
        />
      </div>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText={
          rooms.length === 0
            ? 'Chưa có phòng học nào trong hệ thống'
            : 'Không có phòng học khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <RoomFormModal
        open={formOpen}
        editing={editing}
        buildings={buildings}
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
