import { focusManager, MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from '@/shared/lib/toast'
import { errorMessage } from './errorMessage'

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { silent?: boolean }
    mutationMeta: { silent?: boolean }
  }
}

/** The one place errors are shown. Set `meta: { silent: true }` to handle one locally. */
function report(error: unknown, meta?: { silent?: boolean }) {
  console.error(error)
  if (!meta?.silent) toast.error(errorMessage(error))
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error, query) => report(error, query.meta) }),
  mutationCache: new MutationCache({ onError: (error, _vars, _result, mutation) => report(error, mutation.meta) }),
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
})

// "Window focus" for queries with refetchOnWindowFocus (the permissions): React Query listens only to
// visibilitychange, which never fires for two windows side by side. Clicking into the window counts too.
focusManager.setEventListener((setFocused) => {
  const focus = () => setFocused(true)
  const blur = () => setFocused(false)
  const visibility = () => setFocused(document.visibilityState === 'visible')
  window.addEventListener('focus', focus)
  window.addEventListener('blur', blur)
  document.addEventListener('visibilitychange', visibility)
  return () => {
    window.removeEventListener('focus', focus)
    window.removeEventListener('blur', blur)
    document.removeEventListener('visibilitychange', visibility)
  }
})
