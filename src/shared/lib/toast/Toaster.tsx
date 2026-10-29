import { Toaster as Sonner } from 'sonner'

/** Bottom-center keeps toasts clear of the sheet's save-failure card (bottom-right). */
export function Toaster() {
  return <Sonner position="bottom-center" closeButton toastOptions={{ className: 'text-[13px]' }} />
}
