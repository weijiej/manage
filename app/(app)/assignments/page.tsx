import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AssignmentList } from './assignment-list'
import type { Assignment } from '@/lib/types'

type ClassOption = { id: string; name: string; color: string }
type AssignmentRow = Assignment & { classes: ClassOption | null }

export default async function AssignmentsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: assignments }, { data: classes }] = await Promise.all([
    supabase
      .from('assignments')
      .select('*, classes(id, name, color)')
      .in(
        'class_id',
        (
          await supabase
            .from('classes')
            .select('id')
            .eq('user_id', user.id)
        ).data?.map((c) => c.id) ?? []
      )
      .order('due_date', { ascending: true, nullsFirst: false }),
    supabase
      .from('classes')
      .select('id, name, color')
      .eq('user_id', user.id)
      .order('name'),
  ])

  const assignmentList = (assignments ?? []) as AssignmentRow[]
  const classList = (classes ?? []) as ClassOption[]

  const pendingCount = assignmentList.filter((a) => !a.completed).length

  return (
    <div className="mx-auto max-w-3xl px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Assignments</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {pendingCount} pending · {assignmentList.length} total
        </p>
      </div>

      <AssignmentList assignments={assignmentList} classes={classList} />
    </div>
  )
}
