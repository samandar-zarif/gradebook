import type { TSaveFailure } from '../../../hooks'

export type TProps = { failure: TSaveFailure; onRetry: () => void; onDismiss: () => void }
