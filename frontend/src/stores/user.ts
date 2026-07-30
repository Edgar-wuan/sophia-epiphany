import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi, type User } from '@/api/auth'

const TOKEN_KEY = 'bookshelf_token'
const REFRESH_KEY = 'bookshelf_refresh'
const USER_KEY = 'bookshelf_user'

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem(TOKEN_KEY) || '')
  const refreshToken = ref<string>(localStorage.getItem(REFRESH_KEY) || '')
  const user = ref<User | null>(
    (() => {
      try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null') } catch { return null }
    })()
  )

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const username = computed(() => user.value?.username || '游客')

  function setAuth(t: string, rt: string, u: User) {
    token.value = t
    refreshToken.value = rt
    user.value = u
    localStorage.setItem(TOKEN_KEY, t)
    localStorage.setItem(REFRESH_KEY, rt)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
  }

  async function login(payload: { username: string; password: string }) {
    const res: any = await authApi.login(payload)
    // 兼容后端直接返回 TokenPair 或 ok() 包装
    const data = res.code === 0 ? res.data : res
    if (data && data.access_token) {
      setAuth(data.access_token, data.refresh_token, data.user)
    }
    return res
  }

  function logout() {
    token.value = ''
    refreshToken.value = ''
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
    localStorage.removeItem(USER_KEY)
  }

  async function tryAutoLogin() {
    const storedToken = localStorage.getItem(TOKEN_KEY)
    if (!storedToken) return
    token.value = storedToken
    const storedUser = localStorage.getItem(USER_KEY)
    if (storedUser) {
      try { user.value = JSON.parse(storedUser) } catch { /* ignore */ }
    }
    try {
      const res: any = await authApi.me()
      if (res.code === 0) {
        user.value = res.data
        localStorage.setItem(USER_KEY, JSON.stringify(res.data))
      } else {
        // token 无效但不是严重错误，静默清除
        logout()
      }
    } catch {
      // 网络错误或其他异常，静默清除，不弹窗
      logout()
    }
  }

  return { token, refreshToken, user, isLoggedIn, isAdmin, username, setAuth, login, logout, tryAutoLogin }
})
