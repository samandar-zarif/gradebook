/** Safe, user-facing error codes. Raw Postgres/PostgREST messages never reach the UI. */
export type AppErrorCode = 'conflict' | 'inUse' | 'forbidden' | 'notFound' | 'sessionExpired' | 'invalid' | 'network' | 'unknown'

export class AppError extends Error {
  readonly code: AppErrorCode

  constructor(code: AppErrorCode, options?: { cause?: unknown }) {
    super(code, options)
    this.name = 'AppError'
    this.code = code
  }
}

export const toAppError = (error: unknown) => (error instanceof AppError ? error : new AppError('unknown', { cause: error }))
