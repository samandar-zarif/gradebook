import type { ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/shared/api'
import { RoleProvider } from '@/shared/auth'
import { Toaster } from '@/shared/lib/toast'
import { TooltipProvider } from '@/shared/ui/tooltip'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <RoleProvider>
        <TooltipProvider delayDuration={300}>
          {children}
          <Toaster />
        </TooltipProvider>
      </RoleProvider>
    </QueryClientProvider>
  )
}
