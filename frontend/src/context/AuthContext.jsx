import { createContext, useContext, useMemo, useState } from 'react'
import { TOKEN_KEY, USER_KEY, clearSession } from '../api/client.js'
import { login as apiLogin, me as apiMe } from '../api/student.js'

const AuthContext = createContext(null)

/** Chi luu cac field can dung, khong luu password hash vao localStorage. */
const pickUser = (data) => ({
  id: data.id,
  username: data.username,
  fullName: data.fullName,
  email: data.email,
  phone: data.phone,
  role: data.role,
  status: data.status
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    } catch {
      return null
    }
  })

  const saveUser = (data) => {
    const session = pickUser(data)
    localStorage.setItem(USER_KEY, JSON.stringify(session))
    setUser(session)
    return session
  }

  /** Backend tra { accessToken, refreshToken, user }. */
  const login = async (username, password) => {
    const auth = await apiLogin(username, password)
    const token = auth?.accessToken || auth?.token
    if (!token) {
      throw new Error('Backend không trả về token đăng nhập.')
    }
    localStorage.setItem(TOKEN_KEY, token)
    return saveUser(auth.user || (await apiMe()))
  }

  /** Doc lai thong tin tai khoan, dung sau khi sua ho so. */
  const refreshUser = async () => saveUser(await apiMe())

  const logout = () => {
    clearSession()
    setUser(null)
  }

  const value = useMemo(() => ({ user, login, logout, refreshUser }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
