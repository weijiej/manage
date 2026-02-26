'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MapPin, User } from 'lucide-react'
import type { Class, ClassSchedule, Semester, Teacher } from '@/lib/types'
import { EditClassDialog, DeleteClassButton } from './class-dialogs'

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

export type ClassRow = Class & {
  teachers: Teacher | null
  semesters: Semester | null
  class_schedules: ClassSchedule[]
}

export function ClassList({
  classes,
  teachers,
  semesters,
}: {
  classes: ClassRow[]
  teachers: Teacher[]
  semesters: Semester[]
}) {
  const [selectedSemester, setSelectedSemester] = useState<string>('all')

  const filtered =
    selectedSemester === 'all'
      ? classes
      : selectedSemester === 'none'
      ? classes.filter((c) => c.semester_id === null)
      : classes.filter((c) => c.semester_id === selectedSemester)

  return (
    <>
      {/* Filter bar */}
      {semesters.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedSemester('all')}
            className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
              selectedSemester === 'all'
                ? 'bg-foreground text-background'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            All
            <span className="ml-1.5 tabular-nums opacity-60">{classes.length}</span>
          </button>

          {semesters.map((sem) => {
            const count = classes.filter((c) => c.semester_id === sem.id).length
            return (
              <button
                key={sem.id}
                onClick={() => setSelectedSemester(sem.id)}
                className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                  selectedSemester === sem.id
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {sem.name}
                <span className="ml-1.5 tabular-nums opacity-60">{count}</span>
              </button>
            )
          })}

          {classes.some((c) => c.semester_id === null) && (
            <button
              onClick={() => setSelectedSemester('none')}
              className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                selectedSemester === 'none'
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              No semester
              <span className="ml-1.5 tabular-nums opacity-60">
                {classes.filter((c) => c.semester_id === null).length}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Empty state */}
      {classes.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">No classes yet. Add one to get started.</p>
        </div>
      )}

      {filtered.length === 0 && classes.length > 0 && (
        <div className="rounded-lg border border-dashed border-border py-12 text-center">
          <p className="text-sm text-muted-foreground">No classes in this semester.</p>
        </div>
      )}

      {/* Class grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((cls) => {
          const sortedSchedule = [...cls.class_schedules].sort(
            (a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)
          )

          return (
            <div
              key={cls.id}
              className="group relative flex flex-col rounded-lg border border-border bg-card overflow-hidden"
            >
              {/* Color bar */}
              <div className="h-1.5 w-full" style={{ backgroundColor: cls.color }} />

              <div className="flex flex-1 flex-col gap-3 p-4">
                {/* Name + actions */}
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/classes/${cls.id}`}
                    className="font-semibold text-foreground hover:underline"
                  >
                    {cls.name}
                  </Link>
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <EditClassDialog
                      cls={cls}
                      teachers={teachers}
                      semesters={semesters}
                      schedules={cls.class_schedules}
                    />
                    <DeleteClassButton id={cls.id} name={cls.name} />
                  </div>
                </div>

                {/* Meta */}
                <div className="space-y-1.5">
                  {cls.semesters && (
                    <p className="text-xs font-medium" style={{ color: cls.color }}>
                      {cls.semesters.name}
                    </p>
                  )}
                  {cls.credits != null && (
                    <p className="text-xs text-muted-foreground">{cls.credits} credits</p>
                  )}
                  {cls.location && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {cls.location}
                    </p>
                  )}
                  {cls.teachers && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <User className="h-3 w-3 shrink-0" />
                      {cls.teachers.name}
                    </p>
                  )}
                </div>

                {/* Schedule chips */}
                {sortedSchedule.length > 0 && (
                  <div className="mt-auto flex flex-wrap gap-1.5 border-t border-border pt-3">
                    {sortedSchedule.map((s) => (
                      <span
                        key={s.id}
                        className="rounded-md px-2 py-0.5 text-xs font-medium text-white"
                        style={{ backgroundColor: cls.color + 'cc' }}
                      >
                        {DAYS_SHORT[s.day_of_week]}{' '}
                        {formatTime(s.start_time)}–{formatTime(s.end_time)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
