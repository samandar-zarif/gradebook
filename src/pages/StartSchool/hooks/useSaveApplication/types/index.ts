import type { TApplicationValues } from '../../../schemas'

/** id set: edit the rejected application (which resubmits it); otherwise a new one */
export type TSaveApplication = TApplicationValues & { id?: string }
