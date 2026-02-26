import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, addDays } from 'date-fns'
import Link from 'next/link'
import type { ClassSchedule } from '@/lib/types'
import { WeekCalendar, type ClassBlock } from '../schedule/week-calendar'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const now = new Date()

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  const { data: classes } = await supabase
    .from('classes')
    .select('id, name, color, location, class_schedules(*), semesters(start_date, end_date)')
    .eq('user_id', user.id)

  const classIds = (classes ?? []).map((c) => c.id)

  const [{ data: assignments }, { data: exams }, { data: upcomingEventRows }] = await Promise.all([
    classIds.length > 0
      ? supabase
          .from('assignments')
          .select('id')
          .in('class_id', classIds)
          .eq('completed', false)
          .gte('due_date', format(now, 'yyyy-MM-dd'))
          .lte('due_date', format(addDays(now, 7), 'yyyy-MM-dd'))
      : { data: [] },
    classIds.length > 0
      ? supabase
          .from('exams')
          .select('id')
          .in('class_id', classIds)
          .eq('completed', false)
          .gte('exam_date', format(now, 'yyyy-MM-dd'))
      : { data: [] },
    supabase
      .from('events')
      .select('id')
      .eq('user_id', user.id)
      .eq('attended', false)
      .gte('event_date', format(now, 'yyyy-MM-dd'))
      .lte('event_date', format(addDays(now, 7), 'yyyy-MM-dd')),
  ])

  const blocks: ClassBlock[] = (classes ?? []).flatMap((cls) => {
    const sem = cls.semesters as unknown as { start_date: string; end_date: string } | null
    return ((cls.class_schedules as ClassSchedule[]) ?? []).map((s) => ({
      id: s.id,
      classId: cls.id,
      className: cls.name,
      color: cls.color,
      location: cls.location,
      day_of_week: s.day_of_week,
      start_time: s.start_time,
      end_time: s.end_time,
      semesterStart: sem?.start_date ?? null,
      semesterEnd: sem?.end_date ?? null,
    }))
  })

  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'

  const stats = [
    { label: 'Classes', value: (classes ?? []).length, href: '/classes' },
    { label: 'Due this week', value: (assignments ?? []).length, href: '/assignments' },
    { label: 'Upcoming exams', value: (exams ?? []).length, href: '/exams' },
    { label: 'Events this week', value: (upcomingEventRows ?? []).length, href: '/events' },
  ]

  return (
    <div className="flex h-full flex-col px-8 py-6">
      {/* ── Top bar ──────────────────────────────────────── */}
      <div className="mb-5 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {greeting}, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {format(now, 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {stats.map(({ label, value, href }) => (
            <Link
              key={label}
              href={href}
              className="flex min-w-[84px] flex-col items-center rounded-xl border border-border bg-card px-4 py-2.5 text-center transition-colors hover:bg-accent"
            >
              <span className="text-xl font-semibold text-foreground">{value}</span>
              <span className="mt-0.5 text-xs text-muted-foreground">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Calendar ─────────────────────────────────────── */}
      <div className="min-h-0 flex-1">
        <WeekCalendar blocks={blocks} />
      </div>
    </div>
  )
}
