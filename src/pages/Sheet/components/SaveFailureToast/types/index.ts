import type { TSaveFailure } from '../../../hooks'

export type TSaveFailureToastProps = { failure: TSaveFailure; onRetry: () => void; onDismiss: () => void }
