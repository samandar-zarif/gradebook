import { useQuery } from '@tanstack/react-query'
import { supabase, unwrap } from '@/shared/api'

// One-page query: the courses the student is linked to (RLS: is_course_member), archived ones included
export function useMyCourses() {
  return useQuery({
    queryKey: ['myCourses'],
    queryFn: async () => unwrap(await supabase.from('courses').select('id, name').order('name')),
  })
}
