import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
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
