import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Teacher, Semester } from '@/lib/types'
import { CreateClassDialog } from './class-dialogs'
import { ClassList, type ClassRow } from './class-list'

export default async function ClassesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: classes }, { data: teachers }, { data: semesters }] = await Promise.all([
    supabase
      .from('classes')
      .select('*, teachers(*), semesters(*), class_schedules(*)')
      .eq('user_id', user.id)
      .order('name'),
    supabase
      .from('teachers')
      .select('id, name')
      .eq('user_id', user.id)
      .order('name'),
    supabase
      .from('semesters')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false }),
  ])

  const list = (classes ?? []) as ClassRow[]
  const teacherList = (teachers ?? []) as Teacher[]
  const semesterList = (semesters ?? []) as Semester[]

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Classes</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {list.length} {list.length === 1 ? 'class' : 'classes'}
          </p>
        </div>
        <CreateClassDialog teachers={teacherList} semesters={semesterList} />
      </div>

      <ClassList classes={list} teachers={teacherList} semesters={semesterList} />
    </div>
  )
}
