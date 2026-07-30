import { api } from './http'

export interface Comment {
  id: number
  book_id: number
  chapter_id?: string
  user_id: number
  username?: string
  user_avatar?: string
  parent_id?: number
  content: string
  likes: number
  liked?: boolean
  status: string
  is_pinned: boolean
  created_at?: string
}

export const commentApi = {
  list: (bookId: number, params: { page?: number; page_size?: number; chapter_id?: string }) =>
    api.get('/comments', { params: { book_id: bookId, ...params } }),
  create: (data: { book_id: number; content: string; chapter_id?: string }) =>
    api.post('/comments', data),
  like: (id: number) => api.post(`/comments/${id}/like`),
  delete: (id: number) => api.delete(`/comments/${id}`),
}
