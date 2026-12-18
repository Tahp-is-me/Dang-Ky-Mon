import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FormField from '../../components/ui/FormField'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { prerequisitesService } from '../../services/prerequisites.service'
import { coursesService } from '../../services/courses.service'
import type { Course, Prerequisite } from '../../types'
import { hasError } from '../../utils/validation'

// Giá trị của form thêm ràng buộc tiên quyết.
interface PrerequisiteFormValues {
  courseId: string
  prerequisiteCourseId: string
}

const EMPTY_FORM: PrerequisiteFormValues = {
  courseId: '',
  prerequisiteCourseId: '',
}

interface PrerequisiteFormModalProps {
  open: boolean
  courses: Course[]
  // Các ràng buộc đang có, dùng để báo trùng và kiểm tra vòng.
  existing: Prerequisite[]
  submitting: boolean
  serverError: string | null
  onClose: () => void
  onCreate: (values: PrerequisiteFormValues) => void
}

// Kiểm tra vòng phụ thuộc giống backend: đi ngược chuỗi tiên quyết từ môn tiên quyết,
// nếu gặp lại môn chính thì tạo thành vòng.
function hasCircularDependency(
  existing: Prerequisite[],
  courseId: number,
  prerequisiteCourseId: number,
): boolean {
  const visited = new Set<number>()
  const queue: number[] = [prerequisiteCourseId]
  while (queue.length > 0) {
    const current = queue.shift() as number
    if (current === courseId) return true
    if (!visited.has(current)) {
      visited.add(current)
      existing
        .filter((row) => row.courseId === current)
        .forEach((row) => queue.push(row.prerequisiteCourseId))
    }
  }
  return false
}

// Form thêm môn tiên quyết. BE không có API sửa nên form này chỉ dùng để thêm.
function PrerequisiteFormModal({
  open,
  courses,
  existing,
  submitting,
  serverError,
  onClose,
  onCreate,
}: PrerequisiteFormModalProps) {
  const [values, setValues] = useState<PrerequisiteFormValues>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})

  // Nạp lại dữ liệu mỗi lần mở hộp thoại.
  useEffect(() => {
    if (!open) return
    setErrors({})
    setValues(EMPTY_FORM)
  }, [open])

  function setField(key: keyof PrerequisiteFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // Kiểm tra dữ liệu ở FE trước khi gọi API, cùng luật với backend.
  function validate(): boolean {
    const next: Record<string, string | undefined> = {}
    const courseId = Number(values.courseId)
    const prerequisiteCourseId = Number(values.prerequisiteCourseId)

    if (!values.courseId) next.courseId = 'Chọn môn học cần điều kiện'
    if (!values.prerequisiteCourseId) next.prerequisiteCourseId = 'Chọn môn tiên quyết'

    if (!next.courseId && !next.prerequisiteCourseId) {
      if (courseId === prerequisiteCourseId) {
        next.prerequisiteCourseId = 'Một môn không thể làm môn tiên quyết của chính nó'
      } else if (existing.some((row) => row.courseId === courseId && row.prerequisiteCourseId === prerequisiteCourseId)) {
        next.prerequisiteCourseId = 'Ràng buộc này đã tồn tại'
      } else if (hasCircularDependency(existing, courseId, prerequisiteCourseId)) {
        next.prerequisiteCourseId = 'Tạo thành vòng phụ thuộc, không hợp lệ'
      }
    }

    setErrors(next)
    return !hasError(next)
  }

  function handleSubmit() {
    if (!validate()) return
    onCreate(values)
  }

  return (
    <Modal
      open={open}
      title="Thêm môn tiên quyết"
      onClose={onClose}
      width={600}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Huỷ
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Đang lưu...' : 'Thêm ràng buộc'}
          </button>
        </>
      }
    >
      {serverError && <div className="alert alert-error">{serverError}</div>}

      <div className="form-grid">
        <FormField
          label="Môn học cần điều kiện"
          required
          error={errors.courseId}
          hint="Môn mà sinh viên muốn đăng ký"
        >
          <select value={values.courseId} onChange={(e) => setField('courseId', e.target.value)}>
            <option value="">-- Chọn môn học --</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.courseCode} - {course.courseName} ({course.credits} TC)
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Môn tiên quyết"
          required
          error={errors.prerequisiteCourseId}
          hint="Môn phải học trước"
        >
          <select
            value={values.prerequisiteCourseId}
            onChange={(e) => setField('prerequisiteCourseId', e.target.value)}
          >
            <option value="">-- Chọn môn tiên quyết --</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.courseCode} - {course.courseName} ({course.credits} TC)
              </option>
            ))}
          </select>
        </FormField>
      </div>
    </Modal>
  )
}

const PAGE_SIZE = 10

// Trang 12: quản lý điều kiện môn tiên quyết giữa các môn học.
export default function PrerequisitesPage() {
  const toast = useToast()

  const [rows, setRows] = useState<Prerequisite[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [keyword, setKeyword] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [prereqFilter, setPrereqFilter] = useState('')
  const [page, setPage] = useState(0)

  const [formOpen, setFormOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [confirm, setConfirm] = useState<Prerequisite | null>(null)
  const [confirming, setConfirming] = useState(false)

  // Danh sách môn học cho ô chọn (gồm cả môn đã ẩn).
  useEffect(() => {
    coursesService
      .search({ page: 0, size: 1000 })
      .then((res) => setCourses(res.content))
      .catch(() => setCourses([]))
  }, [])

  const load = useCallback(
    async (courseList: Course[] = courses) => {
      if (courseList.length === 0) {
        setRows([])
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)
      try {
        const data = await prerequisitesService.listAll(courseList.map((course) => course.id))
        data.sort(
          (a, b) =>
            a.courseCode.localeCompare(b.courseCode) ||
            a.prerequisiteCourseCode.localeCompare(b.prerequisiteCourseCode),
        )
        setRows(data)
      } catch (err) {
        setRows([])
        setError(getApiErrorMessage(err))
      } finally {
        setLoading(false)
      }
    },
    [courses],
  )

  // Khi danh sách môn đã có thì mới nạp được ràng buộc.
  useEffect(() => {
    if (courses.length === 0) {
      setLoading(false)
      return
    }
    void load(courses)
  }, [courses, load])

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return rows.filter((row) => {
      if (q) {
        const haystack = [
          row.courseCode,
          row.courseName,
          row.prerequisiteCourseCode,
          row.prerequisiteCourseName,
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      if (courseFilter && String(row.courseId) !== courseFilter) return false
      if (prereqFilter && String(row.prerequisiteCourseId) !== prereqFilter) return false
      return true
    })
  }, [rows, keyword, courseFilter, prereqFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  // Môn đã có trong bộ lọc môn chính, dùng cho ô chọn bộ lọc.
  const courseOptions = useMemo(() => {
    const ids = new Set(rows.map((row) => row.courseId))
    return courses.filter((course) => ids.has(course.id))
  }, [courses, rows])

  function openCreate() {
    setFormError(null)
    setFormOpen(true)
  }

  async function handleCreate(values: PrerequisiteFormValues) {
    const courseId = Number(values.courseId)
    const prerequisiteCourseId = Number(values.prerequisiteCourseId)

    setSubmitting(true)
    setFormError(null)
    try {
      await prerequisitesService.add(courseId, prerequisiteCourseId)
      toast.show('Đã thêm ràng buộc môn tiên quyết', 'success')
      setFormOpen(false)
      await load(courses)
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
      await prerequisitesService.remove(confirm.id)
      toast.show('Đã xoá ràng buộc môn tiên quyết', 'success')
      setConfirm(null)
      await load(courses)
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<Prerequisite>[] = [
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
      key: 'prerequisite',
      header: 'Môn tiên quyết',
      render: (row) => (
        <div>
          <div>{row.prerequisiteCourseCode}</div>
          <small style={{ color: '#64748b' }}>{row.prerequisiteCourseName}</small>
        </div>
      ),
    },
    {
      key: 'credits',
      header: 'Tín chỉ môn tiên quyết',
      width: '180px',
      align: 'center',
      render: (row) => row.prerequisiteCredits,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '90px',
      render: (row) => (
        <div className="row-actions">
          <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirm(row)}>
            Xoá
          </button>
        </div>
      ),
    },
  ]

  const emptyText =
    rows.length === 0 ? 'Chưa có ràng buộc môn tiên quyết nào' : 'Không có ràng buộc khớp bộ lọc'

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Môn tiên quyết</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load(courses)} disabled={loading}>
            Tải lại
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate} disabled={courses.length === 0}>
            Thêm ràng buộc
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
          placeholder="Tìm theo mã hoặc tên môn"
          aria-label="Tìm ràng buộc môn tiên quyết"
        />
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo môn học"
        >
          <option value="">Tất cả môn học</option>
          {courseOptions.map((course) => (
            <option key={course.id} value={course.id}>
              {course.courseCode} - {course.courseName}
            </option>
          ))}
        </select>
        <select
          value={prereqFilter}
          onChange={(e) => {
            setPrereqFilter(e.target.value)
            setPage(0)
          }}
          aria-label="Lọc theo môn tiên quyết"
        >
          <option value="">Tất cả môn tiên quyết</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.courseCode} - {course.courseName}
            </option>
          ))}
        </select>
      </div>

      {!loading && !error && rows.length > 0 && (
        <p className="field-hint" style={{ marginTop: 0 }}>
          Tổng {rows.length} ràng buộc. Muốn đổi ràng buộc thì xoá rồi thêm lại.
        </p>
      )}

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText={emptyText}
        onRetry={() => void load(courses)}
      />

      {!loading && !error && filtered.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

      <PrerequisiteFormModal
        open={formOpen}
        courses={courses}
        existing={rows}
        submitting={submitting}
        serverError={formError}
        onClose={() => setFormOpen(false)}
        onCreate={(values) => void handleCreate(values)}
      />

      {confirm && (
        <ConfirmDialog
          open
          title="Xoá ràng buộc môn tiên quyết"
          message={`Xoá ràng buộc môn ${confirm.prerequisiteCourseName} (${confirm.prerequisiteCourseCode}) là điều kiện của môn ${confirm.courseName} (${confirm.courseCode})? Không thể hoàn tác.`}
          confirmText="Xoá ràng buộc"
          danger
          loading={confirming}
          onConfirm={() => void handleConfirm()}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}
