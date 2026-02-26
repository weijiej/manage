import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { CalendarRange } from 'lucide-react'
import type { Semester } from '@/lib/types'
import {
  CreateSemesterDialog,
  EditSemesterDialog,
  DeleteSemesterButton,
} from './semester-dialogs'

export default async function SemestersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch semesters with a count of assigned classes
  const { data: semesters } = await supabase
    .from('semesters')
    .select('*, classes(id)')
    .eq('user_id', user.id)
    .order('start_date', { ascending: false })

  const list = (semesters ?? []) as (Semester & { classes: { id: string }[] })[]

  return (
    <div className="mx-auto max-w-3xl px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Semesters</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {list.length} {list.length === 1 ? 'semester' : 'semesters'}
          </p>
        </div>
        <CreateSemesterDialog />
      </div>

      {/* Empty state */}
      {list.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <CalendarRange className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            No semesters yet. Create one to start organizing your classes.
          </p>
        </div>
      )}

      {/* Semester list */}
      <div className="space-y-2">
        {list.map((sem) => {
          const start = parseISO(sem.start_date)
          const end = parseISO(sem.end_date)
          const now = new Date()
          const isActive = now >= start && now <= end
          const isPast = now > end
          const classCount = sem.classes.length

          return (
            <div
              key={sem.id}
              className="group flex items-center gap-4 rounded-lg border border-border bg-card px-5 py-4"
            >
              {/* Active indicator */}
              <div
                className={`h-2 w-2 shrink-0 rounded-full ${
                  isActive
                    ? 'bg-emerald-500'
                    : isPast
                    ? 'bg-muted-foreground/30'
                    : 'bg-amber-400'
                }`}
                title={isActive ? 'Active' : isPast ? 'Past' : 'Upcoming'}
              />

              {/* Name + dates */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground">{sem.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarRange className="h-3.5 w-3.5" />
                  {format(start, 'MMM d, yyyy')} – {format(end, 'MMM d, yyyy')}
                </p>
              </div>

              {/* Class count */}
              <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {classCount} {classCount === 1 ? 'class' : 'classes'}
              </span>

              {/* Status badge */}
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                  isActive
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                    : isPast
                    ? 'bg-muted text-muted-foreground'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                }`}
              >
                {isActive ? 'Active' : isPast ? 'Past' : 'Upcoming'}
              </span>

              {/* Actions */}
              <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <EditSemesterDialog semester={sem} />
                <DeleteSemesterButton id={sem.id} name={sem.name} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
