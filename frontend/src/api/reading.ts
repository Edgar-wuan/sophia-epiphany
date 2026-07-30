import { api } from './http'

export interface Progress {
  id: number
  book_id: number
  progress_cfi?: string
  percent: number
  last_chapter?: string
  last_page: number
  last_offset?: number
  total_read_seconds: number
  is_finished: boolean
}

export interface Note {
  id: number
  book_id: number
  cfi?: string
  page: number
  highlighted_text: string
  note?: string
  color: string
  created_at?: string
}

export interface RecentItem {
  progress: Progress
  book: any
}

export const readingApi = {
  getProgress: (bookId: number) => api.get<Progress | null>(`/reading/${bookId}/progress`),
  updateProgress: (bookId: number, data: Partial<Progress>) =>
    api.put(`/reading/${bookId}/progress`, data, { headers: { 'X-Silent': '1' } }),
  heartbeat: (bookId: number, seconds: number) =>
    api.post('/reading/heartbeat', { book_id: bookId, seconds }, { headers: { 'X-Silent': '1' } }),
  recent: () => api.get<RecentItem[]>('/reading/recent'),
  listNotes: (bookId?: number) => api.get<Note[]>('/reading/notes', { params: { book_id: bookId } }),
  createNote: (data: Partial<Note>) => api.post('/reading/notes', data),
  deleteNote: (id: number) => api.delete(`/reading/notes/${id}`),
  exportNotes: (bookId: number) => `/api/v1/reading/notes/export?book_id=${bookId}`,
  stats: () => api.get('/reading/stats'),
  heatmap: (year?: number) => api.get('/reading/heatmap', { params: { year } }),
}
