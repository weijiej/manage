import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Mail, Phone, MapPin, Globe, Building2 } from 'lucide-react'
import type { Teacher, OfficeHours } from '@/lib/types'
import {
  CreateTeacherDialog,
  EditTeacherDialog,
  DeleteTeacherButton,
  OfficeHoursDialog,
} from './teacher-dialogs'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

type TeacherWithOfficeHours = Teacher & { office_hours: OfficeHours[] }

export default async function TeachersPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: teachers } = await supabase
    .from('teachers')
    .select('*, office_hours(*)')
    .eq('user_id', user.id)
    .order('name')

  const list = (teachers ?? []) as TeacherWithOfficeHours[]

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Teachers</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {list.length} {list.length === 1 ? 'teacher' : 'teachers'}
          </p>
        </div>
        <CreateTeacherDialog />
      </div>

      {/* Empty state */}
      {list.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">No teachers yet. Add one to get started.</p>
        </div>
      )}

      {/* Teacher grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((teacher) => {
          const sortedHours = [...teacher.office_hours].sort((a, b) => {
            if (a.day_of_week !== b.day_of_week)
              return (a.day_of_week ?? 0) - (b.day_of_week ?? 0)
            return (a.start_time ?? '').localeCompare(b.start_time ?? '')
          })

          return (
            <div
              key={teacher.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5"
            >
              {/* Top row: name + actions */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">{teacher.name}</p>
                  {teacher.department && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <Building2 className="h-3 w-3" />
                      {teacher.department}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  <OfficeHoursDialog teacher={teacher} officeHours={sortedHours} />
                  <EditTeacherDialog teacher={teacher} />
                  <DeleteTeacherButton id={teacher.id} name={teacher.name} />
                </div>
              </div>

              {/* Contact info */}
              <div className="space-y-1.5">
                {teacher.email && (
                  <a
                    href={`mailto:${teacher.email}`}
                    className="flex items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {teacher.email}
                  </a>
                )}
                {teacher.phone && (
                  <a
                    href={`tel:${teacher.phone}`}
                    className="flex items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    {teacher.phone}
                  </a>
                )}
                {teacher.office_location && (
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {teacher.office_location}
                  </p>
                )}
                {teacher.website && (
                  <a
                    href={teacher.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0" />
                    {teacher.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>

              {/* Office hours */}
              {sortedHours.length > 0 && (
                <div className="border-t border-border pt-3">
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Office Hours
                  </p>
                  <div className="space-y-1">
                    {sortedHours.map((oh) => (
                      <p key={oh.id} className="text-xs text-foreground">
                        <span className="font-medium">
                          {oh.day_of_week !== null ? DAYS[oh.day_of_week] : '—'}
                        </span>
                        {oh.start_time && oh.end_time && (
                          <span className="ml-2 text-muted-foreground">
                            {formatTime(oh.start_time)} – {formatTime(oh.end_time)}
                          </span>
                        )}
                        {oh.location && (
                          <span className="ml-2 text-muted-foreground">· {oh.location}</span>
                        )}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {teacher.notes && (
                <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                  {teacher.notes}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
