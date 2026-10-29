import { toAppError, type TAppErrorCode } from './appError'

// English only until i18n lands; these become t('errors.<code>').
const MESSAGES: Record<TAppErrorCode, string> = {
  conflict: 'Someone else changed this first. Reload and try again.',
  inUse: "It's still in use, so it can't be removed.",
  forbidden: "You don't have permission to do that.",
  notFound: "This doesn't exist anymore.",
  sessionExpired: 'Your session expired. Sign in again.',
  invalid: 'Some values are invalid. Check them and try again.',
  network: 'Connection problem. Check your network and try again.',
  unknown: 'Something went wrong. Try again.',
}

export const errorMessage = (error: unknown) => MESSAGES[toAppError(error).code]
