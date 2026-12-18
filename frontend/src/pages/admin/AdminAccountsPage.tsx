import { useCallback, useEffect, useMemo, useState } from 'react'
import DataTable, { type Column } from '../../components/ui/DataTable'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Pagination from '../../components/ui/Pagination'
import { useToast } from '../../components/ui/Toast'
import { getApiErrorMessage } from '../../api/adminClient'
import { usersService } from '../../services/users.service'
import { getCurrentAdmin } from '../../auth/session'
import type { UserAccount } from '../../types'

const PAGE_SIZE = 10

// Trang quản lý tài khoản admin: xem danh sách và khoá/mở khoá.
export default function AdminAccountsPage() {
  const toast = useToast()
  const currentAdmin = getCurrentAdmin()

  const [users, setUsers] = useState<UserAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [page, setPage] = useState(0)
  const [confirm, setConfirm] = useState<{ kind: 'lock' | 'unlock'; user: UserAccount } | null>(null)
  const [confirming, setConfirming] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // BE trả toàn bộ tài khoản; FE chỉ giữ lại tài khoản có vai trò admin.
      const all = await usersService.list()
      setUsers(all.filter((user) => (user.role ?? '').toLowerCase() === 'admin'))
    } catch (err) {
      setUsers([])
      setError(getApiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages - 1)
  const pageRows = useMemo(
    () => users.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE),
    [users, currentPage],
  )

  async function handleConfirm() {
    if (!confirm) return
    const { kind, user } = confirm
    setConfirming(true)
    try {
      await usersService.updateStatus(user.id, kind === 'lock' ? 'locked' : 'active')
      toast.show(kind === 'lock' ? 'Đã khoá tài khoản admin' : 'Đã mở khoá tài khoản admin', 'success')
      setConfirm(null)
      await load()
    } catch (err) {
      toast.show(getApiErrorMessage(err), 'error')
    } finally {
      setConfirming(false)
    }
  }

  const columns: Column<UserAccount>[] = [
    { key: 'username', header: 'Tên tài khoản' },
    { key: 'fullName', header: 'Họ và tên', render: (row) => row.fullName || '—' },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '140px',
      render: (row) => {
        const locked = row.status === 'locked'
        // Không cho tự khoá tài khoản đang đăng nhập để tránh bị đăng xuất ngoài ý muốn.
        const isSelf = currentAdmin?.id === row.id
        return (
          <button
            type="button"
            className="btn btn-sm"
            disabled={isSelf && !locked}
            title={isSelf && !locked ? 'Không thể tự khoá tài khoản đang đăng nhập' : undefined}
            onClick={() => setConfirm({ kind: locked ? 'unlock' : 'lock', user: row })}
          >
            {locked ? 'Mở khoá' : 'Khoá'}
          </button>
        )
      },
    },
  ]

  const confirmText = confirm
    ? confirm.kind === 'lock'
      ? {
          title: 'Khoá tài khoản admin',
          message: `Khoá tài khoản của ${confirm.user.fullName || confirm.user.username} (${confirm.user.username})? Người này sẽ không đăng nhập được.`,
          confirmText: 'Khoá tài khoản',
          danger: true,
        }
      : {
          title: 'Mở khoá tài khoản admin',
          message: `Mở khoá tài khoản của ${confirm.user.fullName || confirm.user.username} (${confirm.user.username})?`,
          confirmText: 'Mở khoá',
          danger: false,
        }
    : null

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Quản lý tài khoản admin</h1>
        </div>
        <div className="row-actions">
          <button type="button" className="btn" onClick={() => void load()} disabled={loading}>
            Tải lại
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        emptyText="Chưa có tài khoản admin nào trong hệ thống"
        onRetry={() => void load()}
      />

      {!loading && !error && users.length > 0 && (
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      )}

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
