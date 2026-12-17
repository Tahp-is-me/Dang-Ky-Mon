import { useEffect, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import {
  changePassword,
  getActiveSemester,
  getEnrollments,
  getProfile,
  getResults,
  updateProfile
} from '../../api/student.js'
import Modal from '../../components/Modal.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { academicStatusInfo, calcGpa, isRegistrationOpen } from '../../utils/format.js'

const PHONE_PATTERN = /^0\d{9}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ProfilePage() {
  const { refreshUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [semester, setSemester] = useState(null)
  const [results, setResults] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [editOpen, setEditOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [editForm, setEditForm] = useState({ fullName: '', email: '', phone: '' })
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirm: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      // Lay cung API voi 3 module kia de so lieu o ho so khop voi Dang ky, Lich hoc, Ket qua.
      const [data, resultData, myEnrollments, activeSemester] = await Promise.all([
        getProfile(),
        getResults(),
        getEnrollments(),
        getActiveSemester()
      ])
      setProfile(data)
      setSemester(activeSemester)
      setResults(resultData?.results || [])
      setEnrollments(myEnrollments || [])
      setEditForm({
        fullName: data.fullName || '',
        email: data.email || '',
        phone: data.phone || ''
      })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openForm = (setter) => {
    setFormError('')
    setter(true)
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setFormError('')
    // Kiem tra o Frontend truoc: backend bat buoc du 3 field va sdt dung 10 so.
    if (!editForm.fullName.trim()) {
      setFormError('Họ và tên không được để trống')
      return
    }
    if (!EMAIL_PATTERN.test(editForm.email.trim())) {
      setFormError('Email không hợp lệ')
      return
    }
    if (!PHONE_PATTERN.test(editForm.phone.trim())) {
      setFormError('Số điện thoại phải có đúng 10 chữ số và bắt đầu bằng 0')
      return
    }
    setSaving(true)
    try {
      await updateProfile({
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim()
      })
      await refreshUser()
      setEditOpen(false)
      setNotice('Cập nhật thông tin thành công')
      await load()
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const savePassword = async (event) => {
    event.preventDefault()
    setFormError('')
    if (!passwordForm.oldPassword) {
      setFormError('Vui lòng nhập mật khẩu hiện tại')
      return
    }
    if (passwordForm.newPassword.length < 6) {
      setFormError('Mật khẩu mới phải có ít nhất 6 ký tự')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirm) {
      setFormError('Mật khẩu xác nhận không khớp')
      return
    }
    setSaving(true)
    try {
      await changePassword({
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword
      })
      setPasswordOpen(false)
      setPasswordForm({ oldPassword: '', newPassword: '', confirm: '' })
      setNotice('Đổi mật khẩu thành công')
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="card">Đang tải hồ sơ...</div>
  if (error) return <div className="alert error">{error}</div>
  if (!profile) return null

  // Hoc ky hien tai la hoc ky co is_active = 1 trong bang semesters.
  const hasSemester = Boolean(semester)
  const open = isRegistrationOpen(semester)
  // Tinh tu cung du lieu voi trang Ket qua, Dang ky, Lich hoc de cac trang khop nhau.
  const studiedCredits = results.reduce((sum, item) => sum + (item.credits || 0), 0)
  const earnedCredits = results
    .filter((item) => item.status === 'passed')
    .reduce((sum, item) => sum + (item.credits || 0), 0)
  const scoredCount = results.length
  const debtCount = results
    .filter((item) => item.status === 'failed' || item.status === 'debt').length
  // Tinh GPA tu ket qua (chi tinh mon da co diem) de khop voi trang Ket qua.
  const gpa = calcGpa(results)
  const registeredCount = enrollments.length
  // Trang thai lay theo academic_status: studying/reserved/graduated/dropped.
  const statusInfo = academicStatusInfo(profile.academicStatus)

  return (
    <div className="stack">
      {notice && <div className="alert success">{notice}</div>}

      <div className="profile-grid">
        <section className="card">
          <div className="profile-head">
            <div className="avatar big">{profile.fullName?.charAt(0)}</div>
            <div>
              <h2>{profile.fullName}</h2>
              <p className="muted">{profile.studentCode} · {profile.majorName}</p>
              <span className={`badge ${statusInfo.tone}`}>{statusInfo.label}</span>
            </div>
          </div>

          <dl className="info-list">
            <div><dt>Mã sinh viên</dt><dd>{profile.studentCode}</dd></div>
            <div><dt>Ngành học</dt><dd>{profile.majorCode} - {profile.majorName}</dd></div>
            <div><dt>Email</dt><dd>{profile.email || 'Chưa cập nhật'}</dd></div>
            <div><dt>Số điện thoại</dt><dd>{profile.phone || 'Chưa cập nhật'}</dd></div>
            <div>
              <dt>Trạng thái tài khoản</dt>
              <dd>
                <span className={`badge ${statusInfo.tone}`}>{statusInfo.label}</span>
              </dd>
            </div>
            <div>
              <dt>Học kỳ hiện tại</dt>
              <dd>
                {hasSemester ? (
                  <>
                    {semester.semesterName}
                    <span className={`badge ml-8 ${open ? 'green' : 'red'}`}>
                      {open ? 'Đang mở đăng ký' : 'Đóng đăng ký'}
                    </span>
                  </>
                ) : (
                  <>
                    Chưa có học kỳ nào được kích hoạt
                    <span className="badge ml-8 amber">Chưa kích hoạt</span>
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt>Lớp đã đăng ký</dt>
              <dd>{registeredCount} lớp</dd>
            </div>
          </dl>

          <div className="row gap">
            <button className="btn primary" onClick={() => openForm(setEditOpen)}>
              Cập nhật thông tin
            </button>
            <button className="btn ghost" onClick={() => openForm(setPasswordOpen)}>
              Đổi mật khẩu
            </button>
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat card">
            <span>Điểm trung bình (GPA)</span>
            <strong>{gpa ?? '—'}</strong>
            <small>Hệ 10</small>
          </div>
          <div className="stat card">
            <span>Tín chỉ đã đạt</span>
            <strong>{earnedCredits}</strong>
            <small>tín chỉ</small>
          </div>
          <div className="stat card">
            <span>Môn đã có điểm</span>
            <strong>{scoredCount}</strong>
            <small>{studiedCredits} tín chỉ đã học</small>
          </div>
          <div className="stat card danger">
            <span>Môn nợ</span>
            <strong>{debtCount}</strong>
            <small>cần học lại</small>
          </div>
        </section>
      </div>

      {editOpen && (
        <Modal title="Cập nhật thông tin cá nhân" onClose={() => setEditOpen(false)}>
          <form className="form" onSubmit={saveProfile}>
            {formError && <div className="alert error">{formError}</div>}
            <label className="field">
              <span>Họ và tên</span>
              <input
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Số điện thoại (10 chữ số)</span>
              <input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </label>
            <div className="row gap end">
              <button type="button" className="btn ghost" onClick={() => setEditOpen(false)}>Hủy</button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {passwordOpen && (
        <Modal title="Đổi mật khẩu" onClose={() => setPasswordOpen(false)}>
          <form className="form" onSubmit={savePassword}>
            {formError && <div className="alert error">{formError}</div>}
            <label className="field">
              <span>Mật khẩu hiện tại</span>
              <input
                type="password"
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Mật khẩu mới</span>
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Xác nhận mật khẩu mới</span>
              <input
                type="password"
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              />
            </label>
            <div className="row gap end">
              <button type="button" className="btn ghost" onClick={() => setPasswordOpen(false)}>Hủy</button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
