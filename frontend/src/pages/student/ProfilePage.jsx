import { useEffect, useState } from 'react'
import { getErrorMessage } from '../../api/client.js'
import { getActiveSemester, getProfile, getResults, updateProfile, changePassword } from '../../api/student.js'
import Modal from '../../components/Modal.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { academicStatusLabel, calcGpa, isRegistrationOpen } from '../../utils/format.js'

const PHONE_PATTERN = /^0\d{9}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const EMPTY_RESULTS = { results: [], passedCredits: 0, debtCount: 0 }

export default function ProfilePage() {
  const { refreshUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [results, setResults] = useState(EMPTY_RESULTS)
  const [semester, setSemester] = useState(null)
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
      const [data, resultData] = await Promise.all([getProfile(), getResults()])
      setProfile(data)
      setResults(resultData || EMPTY_RESULTS)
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
    getActiveSemester().then(setSemester).catch(() => setSemester(null))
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

  const open = isRegistrationOpen(semester)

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
              <span className="badge blue">
                {academicStatusLabel[profile.academicStatus] || profile.academicStatus}
              </span>
            </div>
          </div>

          <dl className="info-list">
            <div><dt>Mã sinh viên</dt><dd>{profile.studentCode}</dd></div>
            <div><dt>Ngành học</dt><dd>{profile.majorCode} - {profile.majorName}</dd></div>
            <div><dt>Email</dt><dd>{profile.email || 'Chưa cập nhật'}</dd></div>
            <div><dt>Số điện thoại</dt><dd>{profile.phone || 'Chưa cập nhật'}</dd></div>
            <div>
              <dt>Trạng thái tài khoản</dt>
              <dd>{profile.userStatus === 'active' ? 'Đang hoạt động' : profile.userStatus}</dd>
            </div>
            <div>
              <dt>Học kỳ hiện tại</dt>
              <dd>
                {semester ? semester.semesterName : 'Chưa kích hoạt'}
                {semester && (
                  <span className={`badge ml-8 ${open ? 'green' : 'red'}`}>
                    {open ? 'Đang mở đăng ký' : 'Đóng đăng ký'}
                  </span>
                )}
              </dd>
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
            <strong>{calcGpa(results.results) ?? '—'}</strong>
            <small>Hệ 10</small>
          </div>
          <div className="stat card">
            <span>Tín chỉ đã đạt</span>
            <strong>{results.passedCredits ?? 0}</strong>
            <small>tín chỉ</small>
          </div>
          <div className="stat card">
            <span>Môn đã có điểm</span>
            <strong>{(results.results || []).length}</strong>
            <small>môn học</small>
          </div>
          <div className="stat card danger">
            <span>Môn nợ</span>
            <strong>{results.debtCount ?? 0}</strong>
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
