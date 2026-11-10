import { queryOptions } from '@tanstack/react-query'
import { supabase, unwrap, type Tables } from '@/shared/api'

export type TRoleKind = 'head' | 'staff' | 'student'

/** The signed-in person's school membership (CONTEXT: the first active one until a school switcher exists). */
export type TMembership = {
  id: string
  tenantId: string
  /** roles.id: a platform role or the school's own (the matrix row that applies) */
  roleId: number
  tenantName: string
  roleKind: TRoleKind
  roleName: string
  firstName: string
  lastName: string
}

export type TApplication = Tables<'school_applications'>

/** Who is signed in. A person with no membership who isn't an admin is an applicant. */
export type TMe = {
  userId: string
  email: string
  isAdmin: boolean
  member?: TMembership
  /** Their latest school application, if any */
  application?: TApplication
}

async function fetchMe(userId: string, email: string): Promise<TMe> {
  const [isAdmin, members, applications] = await Promise.all([
    supabase.rpc('is_platform_admin'),
    supabase
      .from('school_members')
      .select('id, tenant_id, role_id, first_name, last_name, tenants(name), roles(kind, name)')
      .eq('user_id', userId)
      .is('removed_at', null)
      .order('created_at'),
    supabase.from('school_applications').select('*').eq('applicant_id', userId).order('created_at', { ascending: false }).limit(1),
  ])
  const m = unwrap(members)[0]
  return {
    userId,
    email,
    isAdmin: unwrap(isAdmin),
    application: unwrap(applications)[0],
    member: m && {
      id: m.id,
      tenantId: m.tenant_id,
      tenantName: m.tenants?.name ?? '',
      roleId: m.role_id,
      roleKind: (m.roles?.kind as TRoleKind | undefined) ?? 'staff',
      roleName: m.roles?.name ?? 'Staff',
      firstName: m.first_name,
      lastName: m.last_name,
    },
  }
}

export const meQuery = (userId: string, email: string) =>
  queryOptions({ queryKey: ['me', userId], queryFn: () => fetchMe(userId, email), staleTime: Infinity })
