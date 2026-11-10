import { Outlet } from 'react-router-dom'
import { useRecheckOnForbidden } from '@/features/permissions'
import { Sidebar } from './components'
import { useRefreshOnPermissionChange } from './hooks'

export function AppShell() {
  useRecheckOnForbidden()
  useRefreshOnPermissionChange()
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative flex min-w-0 flex-1 flex-col text-[13px]">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
