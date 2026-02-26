import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MapPin, User, Mail, Phone, Globe, BookOpen, CalendarRange } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import type { Class, Semester, Teacher, ClassSchedule, Assignment, Exam, Note } from '@/lib/types'
import { EditClassDialog, DeleteClassButton } from '../class-dialogs'
import { ScheduleSection } from './schedule-section'
import { ClassNotesSection } from '@/app/(app)/notes/class-notes-section'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

type ClassFull = Class & {
  teachers: Teacher | null
  semesters: Semester | null
  class_schedules: ClassSchedule[]
}

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: cls }, { data: teachers }, { data: semesters }, { data: assignments }, { data: exams }, { data: notes }] =
    await Promise.all([
      supabase
        .from('classes')
        .select('*, teachers(*), semesters(*), class_schedules(*)')
        .eq('id', id)
        .eq('user_id', user.id)
        .single(),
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
      supabase
        .from('assignments')
        .select('id, title, due_date, completed, grade')
        .eq('class_id', id)
        .order('due_date', { ascending: true }),
      supabase
        .from('exams')
        .select('id, title, exam_date, completed, grade')
        .eq('class_id', id)
        .order('exam_date', { ascending: true }),
      supabase
        .from('notes')
        .select('*')
        .eq('class_id', id)
        .order('created_at', { ascending: false }),
    ])

  if (!cls) notFound()

  const classFull = cls as ClassFull
  const teacherList = (teachers ?? []) as Teacher[]
  const semesterList = (semesters ?? []) as Semester[]
  const assignmentList = (assignments ?? []) as Assignment[]
  const examList = (exams ?? []) as Exam[]
  const noteList = (notes ?? []) as Note[]

  // Stats
  const totalAssignments = assignmentList.length
  const completedAssignments = assignmentList.filter((a) => a.completed).length
  const gradedAssignments = assignmentList.filter((a) => a.grade !== null)
  const avgGrade =
    gradedAssignments.length > 0
      ? (gradedAssignments.reduce((sum, a) => sum + (a.grade ?? 0), 0) /
          gradedAssignments.length).toFixed(1)
      : null

  const now = new Date()
  const upcomingDeadlines = [
    ...assignmentList
      .filter((a) => !a.completed && a.due_date && new Date(a.due_date) >= now)
      .map((a) => ({ type: 'Assignment' as const, title: a.title, date: a.due_date! })),
    ...examList
      .filter((e) => !e.completed && e.exam_date && new Date(e.exam_date) >= now)
      .map((e) => ({ type: 'Exam' as const, title: e.title, date: e.exam_date! })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  return (
    <div className="mx-auto max-w-4xl px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: classFull.color }}
          />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{classFull.name}</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
              {classFull.semesters && <span>{classFull.semesters.name}</span>}
              {classFull.credits != null && (
                <span>{classFull.credits} credits</span>
              )}
              {classFull.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {classFull.location}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <EditClassDialog cls={classFull} teachers={teacherList} semesters={semesterList} schedules={classFull.class_schedules} />
          <DeleteClassButton id={classFull.id} name={classFull.name} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assignments">
            Assignments
            {totalAssignments > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                {totalAssignments}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="exams">
            Exams
            {examList.length > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                {examList.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="notes">
            Notes
            {noteList.length > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                {noteList.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
        </TabsList>

        {/* ── Overview tab ── */}
        <TabsContent value="overview" className="space-y-6">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border border-border p-4">
              <p className="text-2xl font-semibold text-foreground">{totalAssignments}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Assignments</p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-2xl font-semibold text-foreground">
                {totalAssignments > 0
                  ? `${Math.round((completedAssignments / totalAssignments) * 100)}%`
                  : '—'}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">Completed</p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-2xl font-semibold text-foreground">
                {avgGrade ?? '—'}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">Avg grade</p>
            </div>
          </div>

          {/* Class info */}
          <section>
            <h2 className="mb-3 text-sm font-semibold text-foreground">Class Info</h2>
            <div className="rounded-lg border border-border divide-y divide-border">
              {classFull.description && (
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Description</p>
                  <p className="text-sm text-foreground">{classFull.description}</p>
                </div>
              )}
              {classFull.teachers && (
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Teacher</p>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      {classFull.teachers.name}
                    </p>
                    {classFull.teachers.email && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" />
                        <a href={`mailto:${classFull.teachers.email}`} className="hover:text-foreground transition-colors">
                          {classFull.teachers.email}
                        </a>
                      </p>
                    )}
                    {classFull.teachers.phone && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" />
                        {classFull.teachers.phone}
                      </p>
                    )}
                    {classFull.teachers.office_location && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {classFull.teachers.office_location}
                      </p>
                    )}
                    {classFull.teachers.website && (
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5" />
                        <a href={classFull.teachers.website} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
                          {classFull.teachers.website.replace(/^https?:\/\//, '')}
                        </a>
                      </p>
                    )}
                  </div>
                </div>
              )}
              {classFull.semesters && (
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Semester</p>
                  <p className="text-sm text-foreground flex items-center gap-1.5">
                    <CalendarRange className="h-3.5 w-3.5 text-muted-foreground" />
                    {classFull.semesters.name}
                    <span className="text-muted-foreground">
                      · {format(parseISO(classFull.semesters.start_date), 'MMM d')}–{format(parseISO(classFull.semesters.end_date), 'MMM d, yyyy')}
                    </span>
                  </p>
                </div>
              )}
              {!classFull.description && !classFull.teachers && !classFull.semesters && (
                <div className="px-4 py-3">
                  <p className="text-sm text-muted-foreground">No additional info.</p>
                </div>
              )}
            </div>
          </section>

          {/* Schedule */}
          <section>
            <h2 className="mb-3 text-sm font-semibold text-foreground">Schedule</h2>
            <div className="rounded-lg border border-border p-4">
              <ScheduleSection
                classId={classFull.id}
                schedules={classFull.class_schedules}
                color={classFull.color}
              />
            </div>
          </section>

          {/* Upcoming deadlines for this class */}
          {upcomingDeadlines.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-foreground">Upcoming</h2>
              <div className="space-y-2">
                {upcomingDeadlines.slice(0, 5).map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(item.date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        item.type === 'Exam'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                      }`}
                    >
                      {item.type}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </TabsContent>

        {/* ── Assignments tab (placeholder) ── */}
        <TabsContent value="assignments">
          <div className="rounded-lg border border-dashed border-border py-12 text-center">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Assignments coming in Phase 6.
            </p>
          </div>
        </TabsContent>

        {/* ── Exams tab (placeholder) ── */}
        <TabsContent value="exams">
          <div className="rounded-lg border border-dashed border-border py-12 text-center">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Exams coming in Phase 6.
            </p>
          </div>
        </TabsContent>

        {/* ── Notes tab ── */}
        <TabsContent value="notes">
          <ClassNotesSection
            classId={classFull.id}
            classColor={classFull.color}
            initialNotes={noteList}
          />
        </TabsContent>

        {/* ── Resources tab (placeholder) ── */}
        <TabsContent value="resources">
          <div className="rounded-lg border border-dashed border-border py-12 text-center">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Resources coming in Phase 4.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
