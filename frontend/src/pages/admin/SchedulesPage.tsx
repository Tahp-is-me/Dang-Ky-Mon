import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { schedulesService, type CreateSchedulePayload } from '../../services/schedules.service'
import { sectionsService } from '../../services/sections.service'
import { roomsService } from '../../services/rooms.service'
import type { Room, Schedule, Section } from '../../types'
import { hasError, positiveIntError } from '../../utils/validation'

// Thứ theo quy ước backend: 2 = thứ Hai ... 8 = Chủ nhật.
const DAY_LABEL: Record<number, string> = {
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
  7: 'Thứ 7',
  8: 'Chủ nhật',
}

const DAY_OPTIONS = [2, 3, 4, 5, 6, 7, 8]

// Một dòng trong bảng: lịch học kèm thông tin lớp để hiển thị và lọc.
interface ScheduleRow extends Schedule {
  courseName: string
  semesterId: number
  semesterCode: string
}

// Giá trị của form dùng chung cho cả thêm và sửa.
interface ScheduleFormValues {
  sectionId: string
  roomId: string
  dayOfWeek: string
  startPeriod: string
  endPeriod: string
  startWeek: string
  endWeek: string
}

const EMPTY_FORM: ScheduleFormValues = {
  sectionId: '',
  roomId: '',
  dayOfWeek: '',
  startPeriod: '',
  endPeriod: '',
  startWeek: '1',
  endWeek: '15',
}

// Hai ca học trùng nhau khi cùng thứ, tiết giao nhau và tuần giao nhau.
// Dùng đúng công thức của ScheduleService.overlaps để báo lỗi giống backend.
function isOverlap(a: ScheduleFormValues, b: ScheduleRow): boolean {
  return (
    Number(a.dayOfWeek) === b.dayOfWeek &&
    Number(a.startPeriod) <= b.endPeriod &&
    b.startPeriod <= Number(a.endPeriod) &&
    Number(a.startWeek) <= b.endWeek &&
    b.startWeek <= Number(a.endWeek)
  )
}

function timeText(row: Pick<Schedule, 'dayOfWeek' | 'startPeriod' | 'endPeriod' | 'startWeek' | 'endWeek'>): string {
  return `${DAY_LABEL[row.dayOfWeek] ?? ''}, tiết ${row.startPeriod}-${row.endPeriod}, tuần ${row.startWeek}-${row.endWeek}`
}

interface ScheduleFormModalProps {
  open: boolean
  // null: thêm mới; có giá trị: sửa ca học này.
  editing: ScheduleRow | null
  sections: Section[]
  rooms: Room[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: ScheduleFormValues) => void
  onUpdate: (values: ScheduleFormValues) => void
}

// Một form dùng cho cả thêm và sửa ca học.
// BE không cho đổi lớp học phần của ca đã tạo, nên ô này khoá ở chế độ sửa.
function ScheduleFormModal({
  open,
  editing,
  sections,
  rooms,
  submitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: ScheduleFormModalProps) {
  const [values, setValues] = useState<ScheduleFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    if (editing) {
      setValues({
        sectionId: String(editing.sectionId),
        roomId: String(editing.roomId),
        dayOfWeek: String(editing.dayOfWeek),
        startPeriod: String(editing.startPeriod),
        endPeriod: String(editing.endPeriod),
        startWeek: String(editing.startWeek),
        endWeek: String(editing.endWeek),
      })
    } else {
      setValues(EMPTY_FORM)
    }
  }, [open, editing])

  function setField(key: keyof ScheduleFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở frontend, cùng luật với backend.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}

    if (!editing) {
      if (!values.sectionId) next.sectionId = 'Chọn lớp học phần'
    }
    if (!values.roomId) next.roomId = 'Chọn phòng học'

    if (!values.dayOfWeek) next.dayOfWeek = 'Chọn thứ trong tuần'

    next.startPeriod = positiveIntError(values.startPeriod, 'Tiết bắt đầu')
    if (!next.startPeriod && Number(values.startPeriod) > 127) {
      next.startPeriod = 'Tiết bắt đầu không được vượt quá 127'
    }

    next.endPeriod = positiveIntError(values.endPeriod, 'Tiết kết thúc')
    if (!next.endPeriod && Number(values.endPeriod) > 127) {
      next.endPeriod = 'Tiết kết thúc không được vượt quá 127'
    }
    if (!next.startPeriod && !next.endPeriod && Number(values.endPeriod) <= Number(values.startPeriod)) {
      next.endPeriod = 'Tiết kết thúc phải lớn hơn tiết bắt đầu'
    }

    next.startWeek = positiveIntError(values.startWeek, 'Tuần bắt đầu')
    if (!next.startWeek && Number(values.startWeek) > 127) {
      next.startWeek = 'Tuần bắt đầu không được vượt quá 127'
    }

    next.endWeek = positiveIntError(values.endWeek, 'Tuần kết thúc')
    if (!next.endWeek && Number(values.endWeek) > 127) {
      next.endWeek = 'Tuần kết thúc không được vượt quá 127'
    }
    if (!next.startWeek && !next.endWeek && Number(values.endWeek) < Number(values.startWeek)) {
      next.endWeek = 'Tuần kết thúc phải lớn hơn hoặc bằng tuần bắt đầu'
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
      title={editing ? 'Sửa ca học' : 'Thêm ca học'}
      onClose={onClose}
      width={680}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm ca học'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField
          label="Lớp học phần"
          required
          error={errors.sectionId}
          hint={editing ? 'Không đổi được lớp của ca đã tạo' : 'Chỉ chọn được lớp đang mở hoặc đã đóng'}
        >
          <select
            value={values.sectionId}
            disabled={Boolean(editing)}
            onChange={(e) => setField('sectionId', e.target.value)}
          >
            <option value="">-- Chọn lớp học phần --</option>
            {sections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.sectionCode} - {section.courseName} ({section.semesterCode})
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Phòng học" required error={errors.roomId}>
          <select value={values.roomId} onChange={(e) => setField('roomId', e.target.value)}>
            <option value="">-- Chọn phòng học --</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.roomCode} - {room.roomName} ({room.building})
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Thứ trong tuần" required error={errors.dayOfWeek}>
          <select value={values.dayOfWeek} onChange={(e) => setField('dayOfWeek', e.target.value)}>
            <option value="">-- Chọn thứ --</option>
            {DAY_OPTIONS.map((day) => (
              <option key={day} value={day}>
                {DAY_LABEL[day]}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Tiết bắt đầu" required error={errors.startPeriod} hint="Từ 1 đến 127">
          <input
            type="number"
            min={1}
            max={127}
            step={1}
            value={values.startPeriod}
            onChange={(e) => setField('startPeriod', e.target.value)}
            placeholder="1"
          />
        </FormField>

        <FormField label="Tiết kết thúc" required error={errors.endPeriod} hint="Lớn hơn tiết bắt đầu">
          <input
            type="number"
            min={1}
            max={127}
            step={1}
            value={values.endPeriod}
            onChange={(e) => setField('endPeriod', e.target.value)}
            placeholder="3"
          />
        </FormField>

        <FormField label="Tuần bắt đầu" required error={errors.startWeek} hint="Từ 1 đến 127">
          <input
            type="number"
            min={1}
            max={127}
            step={1}
            value={values.startWeek}
            onChange={(e) => setField('startWeek', e.target.value)}
            placeholder="1"
          />
        </FormField>

        <FormField label="Tuần kết thúc" required error={errors.endWeek} hint="Không nhỏ hơn tuần bắt đầu">
          <input
            type="number"
            min={1}
            max={127}
            step={1}
            value={values.endWeek}
            onChange={(e) => setField('endWeek', e.target.value)}
            placeholder="15"
          />
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 11: xếp lịch học cho các lớp học phần.
export default function SchedulesPage() {
  const toast = useToast()

  const [rows, setRows] = useState<ScheduleRow[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [sectionFilter, setSectionFilter] = useState('')
  const [roomFilter, setRoomFilter] = useState('')
  const [dayFilter, setDayFilter] = useState('')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ScheduleRow | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Danh sách lớp đang hiện; lịch học lấy theo từng lớp rồi gộp lại.
      const sectionList = await sectionsService.list()
      const scheduleList = await schedulesService.listAll(sectionList.map((item) => item.id))
      const sectionMap = new Map(sectionList.map((item) => [item.id, item]))
      const merged: ScheduleRow[] = scheduleList.map((schedule) => {
        const section = sectionMap.get(schedule.sectionId)
        return {
          ...schedule,
          courseName: section?.courseName ?? '',
          semesterId: section?.semesterId ?? 0,
          semesterCode: section?.semesterCode ?? '',
        }
      })
      merged.sort(
        (a, b) =>
          a.sectionCode.localeCompare(b.sectionCode) ||
          a.dayOfWeek - b.dayOfWeek ||
          a.startPeriod - b.startPeriod ||
          a.startWeek - b.startWeek,
      )
      setSections(sectionList)
      setRows(merged)
    } catch (err) {
      setRows([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Phòng học cho ô chọn: chỉ phòng đang hoạt động (BE chặn phòng đã ẩn).
  useEffect(() => {
    let alive = true
    roomsService
      .list()
      .then((list) => {
        if (alive) setRooms(list)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])

  // Không xếp lịch cho lớp đã huỷ (BE chặn).
  const openSections = useMemo(() => sections.filter((item) => item.status !== 'cancelled'), [sections])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return rows.filter((row) => {
      if (q) {
        const haystack = [
          row.sectionCode,
          row.courseName,
          row.roomCode,
          row.roomName,
          row.lecturerName,
          row.semesterCode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (sectionFilter && String(row.sectionId) !== sectionFilter) return false
      if (roomFilter && String(row.roomId) !== roomFilter) return false
      if (dayFilter && String(row.dayOfWeek) !== dayFilter) return false
      return true
    })
  }, [rows, keyword, sectionFilter, roomFilter, dayFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  function openCreate() {
    setEditing(null)
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: ScheduleFormValues) {
    const section = sections.find((item) => item.id === Number(values.sectionId))
    if (!section) {
      setFormError('Chọn lớp học phần')
      return
    }

    // Kiểm tra trùng phòng và trùng lịch giảng viên ở frontend trước khi gọi API,
    // để có câu lỗi rõ ràng thay vì lỗi chung của backend.
    const clash = rows.find((row) => {
      if (row.semesterId !== section.semesterId) return false
      const sameRoom = row.roomId === Number(values.roomId)
      const sameLecturer = row.lecturerId === section.lecturerId
      if (!sameRoom && !sameLecturer) return false
      return isOverlap(values, row)
    })
    if (clash) {
      const sameRoom = clash.roomId === Number(values.roomId)
      const sameLecturer = clash.lecturerId === section.lecturerId
      const kind =
        sameRoom && sameLecturer
          ? 'Trùng phòng học và lịch giảng viên'
          : sameRoom
            ? 'Trùng phòng học'
            : 'Trùng lịch giảng viên'
      setFormError(`${kind} với lớp ${clash.sectionCode} (${timeText(clash)})`)
      return
    }

    const payload: CreateSchedulePayload = {
      sectionId: section.id,
      roomId: Number(values.roomId),
      dayOfWeek: Number(values.dayOfWeek),
      startPeriod: Number(values.startPeriod),
      endPeriod: Number(values.endPeriod),
      startWeek: Number(values.startWeek),
      endWeek: Number(values.endWeek),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await schedulesService.create(payload)
      toast.show('Đã thêm ca học', 'success')
      setFormOpen(false)
      await load()
    } catch (err) {
      setFormError(getApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const columns: Column<ScheduleRow>[] = [
    {
      key: 'section',
      header: 'Lớp học phần',
      render: (row) => (
        <div>
          <div>{row.sectionCode}</div>
          <small style={{ color: '#64748b' }}>
            {row.courseName} · {row.semesterCode}
          </small>
        </div>
      ),
    },
    {
      key: 'dayOfWeek',
      header: 'Thứ',
      width: '100px',
      render: (row) => DAY_LABEL[row.dayOfWeek] ?? row.dayOfWeek,
    },
    {
      key: 'period',
      header: 'Tiết',
      width: '100px',
      render: (row) => `${row.startPeriod} - ${row.endPeriod}`,
    },
    {
      key: 'week',
      header: 'Tuần',
      width: '110px',
      render: (row) => `${row.startWeek} - ${row.endWeek}`,
    },
    {
      key: 'room',
      header: 'Phòng học',
      render: (row) => (
        <div>
          <div>{row.roomCode}</div>
          <small style={{ color: '#64748b' }}>{row.building}</small>
        </div>
      ),
    },
    {
      key: 'lecturer',
      header: 'Giảng viên',
      render: (row) => row.lecturerName,
    },
  ]

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Xếp lịch học</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            Thêm ca học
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
          placeholder="Tìm theo mã lớp, môn học, phòng, giảng viên"
          aria-label="Tìm ca học"
        />
        <select
          value={sectionFilter}
          onChange={(e) => {
            setSectionFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo lớp học phần"
        >
          <option value="">Tất cả lớp học phần</option>
          {openSections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.sectionCode}
            </option>
          ))}
        </select>
        <select
          value={roomFilter}
          onChange={(e) => {
            setRoomFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo phòng học"
        >
          <option value="">Tất cả phòng học</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.roomCode}
            </option>
          ))}
        </select>
        <select
          value={dayFilter}
          onChange={(e) => {
            setDayFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo thứ"
        >
          <option value="">Tất cả các thứ</option>
          {DAY_OPTIONS.map((day) => (
            <option key={day} value={day}>
              {DAY_LABEL[day]}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText={
          rows.length === 0 ? 'Chưa có ca học nào trong hệ thống' : 'Không có ca học khớp bộ lọc'
        }
        onRetry={() => void load()}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <ScheduleFormModal
        open={formOpen}
        editing={editing}
        sections={openSections}
        rooms={rooms}
        submitting={submitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(values) => void handleCreate(values)}
        onUpdate={() => undefined}
      />
    </div>
  )
}
