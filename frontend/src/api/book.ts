import { api } from './http'

import { useUserStore } from '@/stores/user'

export interface Book {
  id: number
  title: string
  author?: string
  description?: string
  publisher?: string
  publish_year?: number
  language: string
  format: string
  cover_path?: string
  file_size: number
  page_count?: number
  category_id?: number
  category_name?: string
  series_id?: number
  series_index?: number
  view_count: number
  download_count: number
  is_featured: boolean
  tags: string[]
  created_at?: string
}

export interface BookListParams {
  q?: string
  category_id?: number
  tag?: string
  author?: string
  format?: string
  sort?: string
  order?: string
  page?: number
  page_size?: number
}

export const bookApi = {
  list: (params: BookListParams) => api.get('/books', { params }),
  detail: (id: number) => api.get<Book>(`/books/${id}`),
  coverUrl: (id: number) => `/api/v1/books/${id}/cover`,
  contentUrl: (id: number) => `/api/v1/books/${id}/content`,
  downloadUrl: (id: number) => `/api/v1/books/${id}/download`,
  download: async (id: number, filename?: string) => {
    // 使用 fetch 直接下载，确保 token 正确携带，避免 axios 拦截器对 blob 的特殊处理
    const userStore = useUserStore()
    const token = userStore.token || ''
    const url = `/api/v1/books/${id}/download`
    const res = await fetch(url, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      let msg = `下载失败 (${res.status})`
      try {
        const obj = JSON.parse(text)
        if (obj?.message) msg = obj.message
      } catch {
        if (text) msg = text.slice(0, 120)
      }
      throw new Error(msg)
    }
    const blob = await res.blob()
    const cd = res.headers.get('Content-Disposition') || ''
    let name = filename || ''
    if (!name) {
      const utf8Match = cd.match(/filename\*=UTF-8''([^;]+)/i)
      const asciiMatch = cd.match(/filename="?([^";]+)"?/i)
      if (utf8Match?.[1]) name = decodeURIComponent(utf8Match[1])
      else if (asciiMatch?.[1]) name = asciiMatch[1]
      else name = `book-${id}`
    }
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = name
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000)
  },
  categories: () => api.get('/books/categories'),
  tagTree: () => api.get('/books/tag-tree'),
  update: (id: number, data: Partial<Book>) => api.put(`/books/${id}`, data),
}
