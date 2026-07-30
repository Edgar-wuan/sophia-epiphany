import http, { api } from './http'

export const adminApi = {
  uploadBook: (formData: FormData) =>
    http.post('/admin/books', formData),
  listBooks: (params: { page?: number; page_size?: number; q?: string }) =>
    api.get('/admin/books', { params }),
  updateBook: (id: number, data: any) => api.put(`/books/${id}`, data),
  deleteBook: (id: number) => api.delete(`/admin/books/${id}`),
  uploadCover: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return http.post(`/admin/books/${id}/cover`, form)
  },
  createCategory: (data: { name: string; parent_id?: number; sort_order?: number }) => {
    const form = new FormData()
    form.append('name', data.name)
    if (data.parent_id) form.append('parent_id', String(data.parent_id))
    if (data.sort_order) form.append('sort_order', String(data.sort_order))
    return api.post('/admin/categories', form)
  },
  listUsers: (params: { q?: string; banned?: boolean; page?: number; page_size?: number }) =>
    api.get('/admin/users', { params }),
  banUser: (userId: number, reason: string, days: number) => {
    const form = new FormData()
    form.append('reason', reason)
    form.append('days', String(days))
    return api.post(`/admin/users/${userId}/ban`, form)
  },
  unbanUser: (userId: number) => api.delete(`/admin/users/${userId}/ban`),
  listComments: (params: { status?: string; page?: number; page_size?: number }) =>
    api.get('/admin/comments', { params }),
  moderateComment: (id: number, action: string) => {
    const form = new FormData()
    form.append('action', action)
    return api.put(`/admin/comments/${id}/moderate`, form)
  },
  listSensitiveWords: () => api.get('/admin/sensitive-words'),
  addSensitiveWord: (word: string) => {
    const form = new FormData()
    form.append('word', word)
    return api.post('/admin/sensitive-words', form)
  },
  deleteSensitiveWord: (word: string) =>
    api.delete('/admin/sensitive-words', { params: { word } }),
  reloadSensitiveWords: () => api.post('/admin/sensitive-words/reload'),
  getTagHierarchy: () => api.get('/admin/tag-hierarchy'),
  updateTagHierarchy: (data: any) => api.put('/admin/tag-hierarchy', data),
  dashboard: () => api.get('/admin/dashboard'),
}
