export interface ApiError {
  status: number
  message: string
  code: string
  details?: unknown
}

export interface PagedResponse<T> {
  data: T[]
  meta: {
    total: number
    page: number
    pageSize: number
    timestamp: string
  }
}

export interface ApiResponse<T> {
  data: T
  meta: { timestamp: string }
  error: null | { code: string; message: string }
}
