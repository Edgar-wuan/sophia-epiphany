import axios, { AxiosInstance, AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const http: AxiosInstance = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
})

// 请求拦截：自动带 token
http.interceptors.request.use((config) => {
  const userStore = useUserStore()
  if (userStore.token) {
    config.headers.Authorization = `Bearer ${userStore.token}`
  }
  return config
})

// 响应拦截：统一错误处理
http.interceptors.response.use(
  (response) => {
    const data = response.data
    // 文件流直接返回
    if (response.config.responseType === 'blob' || response.config.responseType === 'arraybuffer') {
      return response
    }
    // 静默请求（进度同步等）直接返回 data，不做全局提示
    if (response.config.headers?.['X-Silent']) {
      return data
    }
    if (data && typeof data === 'object' && 'code' in data) {
      if (data.code === 0) return data
      // 静默处理 /auth/me 的非零响应
      const url = response.config?.url || ''
      if (url.includes('/auth/me')) {
        return Promise.reject(data)
      }
      ElMessage.error(data.message || '请求失败')
      // 业务码 40101（token 失效）才清空登录态
      if (data.code === 40101) {
        const userStore = useUserStore()
        userStore.logout()
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
      return Promise.reject(data)
    }
    return data
  },
  (error) => {
    const config = error.config || {}
    const url = config?.url || ''
    // 静默请求：直接 reject，不弹窗
    if (config.headers?.['X-Silent']) {
      return Promise.reject(error)
    }
    const status = error.response?.status
    const detail = error.response?.data?.detail || error.response?.data?.message
    // 只有当确认是 token 真的失效（401 + "未登录"类提示）才清空登录态
    if (status === 401) {
      const userStore = useUserStore()
      if (detail && /(未登录|令牌|token|登录)/i.test(String(detail))) {
        if (userStore.isLoggedIn) {
          userStore.logout()
          if (window.location.pathname !== '/login') {
            window.location.href = '/login'
          }
        }
      }
    }
    // 静默处理 /auth/me 的错误（tryAutoLogin 调用，不弹窗）
    if (url.includes('/auth/me')) {
      console.debug('[HTTP] auth/me 请求失败，静默处理')
      return Promise.reject(error)
    }
    if (import.meta.env.DEV) {
      console.error('[HTTP ERR]', status, url, detail || error.message)
    }
    ElMessage.error(detail || error.message || '网络错误')
    return Promise.reject(error)
  }
)

export default http

// 便捷方法 - 返回完整的 {code, message, data, total} 响应对象
export const api = {
  get: <T = any>(url: string, config?: AxiosRequestConfig) =>
    http.get(url, config) as Promise<ApiResponse<T>>,
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    http.post(url, data, config) as Promise<ApiResponse<T>>,
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig) =>
    http.put(url, data, config) as Promise<ApiResponse<T>>,
  delete: <T = any>(url: string, config?: AxiosRequestConfig) =>
    http.delete(url, config) as Promise<ApiResponse<T>>,
}

export interface ApiResponse<T = any> {
  code: number
  message: string
  data: T
  total?: number
  page?: number
  page_size?: number
}

export type PageData<T = any> = ApiResponse<T[]>
