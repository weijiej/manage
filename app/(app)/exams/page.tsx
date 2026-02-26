import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ExamList } from './exam-list'
import type { Exam } from '@/lib/types'

type ClassOption = { id: string; name: string; color: string }
type ExamRow = Exam & { classes: ClassOption | null }

export default async function ExamsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: exams }, { data: classes }] = await Promise.all([
    supabase
      .from('exams')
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
      .order('exam_date', { ascending: true, nullsFirst: false }),
    supabase
      .from('classes')
      .select('id, name, color')
      .eq('user_id', user.id)
      .order('name'),
  ])

  const examList = (exams ?? []) as ExamRow[]
  const classList = (classes ?? []) as ClassOption[]

  const pendingCount = examList.filter((e) => !e.completed).length

  return (
    <div className="mx-auto max-w-3xl px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Exams</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {pendingCount} upcoming · {examList.length} total
        </p>
      </div>

      <ExamList exams={examList} classes={classList} />
    </div>
  )
}
