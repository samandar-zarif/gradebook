export type TCodeFormProps = {
  email: string
  /** Sends a new email (the same call that sent the first one) */
  onResend: () => Promise<{ offline: boolean }>
  onBack: () => void
}
