'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { format, addDays, startOfWeek, isToday, addWeeks, subWeeks, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { cn } from '@/lib/utils'

// ── Constants ─────────────────────────────────────────────────
const HOUR_HEIGHT = 64
const DAY_START   = 0
const DAY_END     = 24
const TOTAL_HOURS = DAY_END - DAY_START
const HOURS = Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => DAY_START + i)

// ── Types ──────────────────────────────────────────────────────
export type ClassBlock = {
  id: string
  classId: string
  className: string
  color: string
  location: string | null
  day_of_week: number
  start_time: string
  end_time: string
  semesterStart: string | null
  semesterEnd: string | null
}

type DayEvent = {
  id: string
  type: 'assignment' | 'exam' | 'event'
  title: string
  color: string
  orgId: string | null  // null = standalone event, undefined = assignment/exam
}

type TimedEventBlock = {
  id: string
  title: string
  color: string
  location: string | null
  start_time: string
  end_time: string | null
  attended: boolean
  orgId: string | null
}

type TimedExamBlock = {
  id: string
  title: string
  color: string
  location: string | null
  start_time: string
}

type OrgItem = { id: string; name: string; color: string }

// ── Helpers ────────────────────────────────────────────────────
function timeToMinutes(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function toPx(minutes: number) {
  return ((minutes - DAY_START * 60) / 60) * HOUR_HEIGHT
}

function fmtHour(h: number) {
  if (h === 0 || h === 24) return '12 AM'
  if (h === 12) return '12 PM'
  return h > 12 ? `${h - 12} PM` : `${h} AM`
}

function fmtTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const p = h >= 12 ? 'PM' : 'AM'
  const hr = h % 12 || 12
  return m === 0 ? `${hr} ${p}` : `${hr}:${String(m).padStart(2, '0')} ${p}`
}

function blockVisibleInWeek(block: ClassBlock, weekStart: Date): boolean {
  if (!block.semesterStart || !block.semesterEnd) return true
  const weekEnd = addDays(weekStart, 6)
  const semStart = parseISO(block.semesterStart)
  const semEnd = parseISO(block.semesterEnd)
  return weekStart <= semEnd && weekEnd >= semStart
}

function weekLabel(weekStart: Date) {
  const end = addDays(weekStart, 6)
  if (weekStart.getMonth() === end.getMonth()) {
    return `${format(weekStart, 'MMMM d')} – ${format(end, 'd, yyyy')}`
  }
  return `${format(weekStart, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`
}

// ── Filter UI components ───────────────────────────────────────
function FilterItem({
  label,
  color,
  checked,
  onToggle,
}: {
  label: string
  color: string
  checked: boolean
  onToggle: () => void
}) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-accent/60"
    >
      <div
        className="h-3 w-3 shrink-0 rounded-sm border-2 transition-colors"
        style={{
          borderColor: color,
          backgroundColor: checked ? color : 'transparent',
        }}
      />
      <span className="truncate text-xs text-foreground">{label}</span>
    </button>
  )
}

function FilterSection({
  label,
  expanded,
  onToggle,
  children,
}: {
  label: string
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div>
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-1 rounded-md px-2 py-1 transition-colors hover:bg-accent/60"
      >
        <ChevronDown
          className={cn(
            'h-3 w-3 shrink-0 text-muted-foreground transition-transform duration-150',
            !expanded && '-rotate-90'
          )}
        />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {label}
        </span>
      </button>
      {expanded && <div className="mt-0.5 space-y-0.5">{children}</div>}
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────
export function WeekCalendar({ blocks }: { blocks: ClassBlock[] }) {
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 0 })
  )
  const [events, setEvents] = useState<Record<string, DayEvent[]>>({})
  const [timedEvents, setTimedEvents] = useState<Record<string, TimedEventBlock[]>>({})
  const [timedExams, setTimedExams] = useState<Record<string, TimedExamBlock[]>>({})
  const [orgs, setOrgs] = useState<OrgItem[]>([])
  const [now, setNow] = useState(new Date())
  const scrollRef = useRef<HTMLDivElement>(null)

  // ── Filter state (hidden = not shown; default everything visible) ──
  const [hiddenClasses, setHiddenClasses] = useState<Set<string>>(new Set())
  const [showExams, setShowExams] = useState(true)
  const [showAssignments, setShowAssignments] = useState(true)
  const [hiddenOrgs, setHiddenOrgs] = useState<Set<string>>(new Set())
  const [showStandalone, setShowStandalone] = useState(true)

  // ── Panel section expand/collapse ──────────────────────────
  const [expanded, setExpanded] = useState({ classes: true, deadlines: true, events: true })

  // Derive class list for the filter panel from the blocks prop
  const classItems = useMemo(() => {
    const seen = new Map<string, OrgItem>()
    for (const b of blocks) {
      if (!seen.has(b.classId) && blockVisibleInWeek(b, weekStart))
        seen.set(b.classId, { id: b.classId, name: b.className, color: b.color })
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [blocks, weekStart])

  // Tick current time every minute
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  // Scroll to current time on mount
  useEffect(() => {
    if (!scrollRef.current) return
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
    scrollRef.current.scrollTop = Math.max(0, toPx(nowMin) - 160)
  }, [])

  // Fetch orgs once on mount (for filter panel labels)
  useEffect(() => {
    createClient()
      .from('organizations')
      .select('id, name, color')
      .order('name')
      .then(({ data }) => setOrgs(data ?? []))
  }, [])

  // Fetch deadlines + events for the visible week
  useEffect(() => {
    const classIds = [...new Set(blocks.map((b) => b.classId))]
    const start = format(weekStart, 'yyyy-MM-dd')
    const end   = format(addDays(weekStart, 6), 'yyyy-MM-dd')
    const supabase = createClient()

    async function load() {
      const byDate: Record<string, DayEvent[]> = {}
      const newTimedEvents: Record<string, TimedEventBlock[]> = {}
      const newTimedExams: Record<string, TimedExamBlock[]> = {}

      // Assignments + exams (only when user has classes)
      if (classIds.length > 0) {
        const [{ data: asgns }, { data: exams }] = await Promise.all([
          supabase
            .from('assignments')
            .select('id, title, due_date, classes(color)')
            .in('class_id', classIds)
            .gte('due_date', start)
            .lte('due_date', end)
            .eq('completed', false),
          supabase
            .from('exams')
            .select('id, title, exam_date, location, classes(color)')
            .in('class_id', classIds)
            .gte('exam_date', start)
            .lte('exam_date', end)
            .eq('completed', false),
        ])

        for (const a of asgns ?? []) {
          if (!a.due_date) continue
          const k = a.due_date.slice(0, 10)
          const cls = a.classes as unknown as { color: string } | null
          byDate[k] = [
            ...(byDate[k] ?? []),
            { id: a.id, type: 'assignment', title: a.title, color: cls?.color ?? '#6366f1', orgId: null },
          ]
        }

        for (const e of exams ?? []) {
          if (!e.exam_date) continue
          const examDate = new Date(e.exam_date)
          const h = examDate.getHours()
          const m = examDate.getMinutes()
          const k = e.exam_date.slice(0, 10)
          const cls = e.classes as unknown as { color: string } | null
          const color = cls?.color ?? '#6366f1'

          if (h !== 0 || m !== 0) {
            const start_time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`
            newTimedExams[k] = [
              ...(newTimedExams[k] ?? []),
              { id: e.id, title: e.title, color, location: e.location, start_time },
            ]
          } else {
            byDate[k] = [
              ...(byDate[k] ?? []),
              { id: e.id, type: 'exam', title: e.title, color, orgId: null },
            ]
          }
        }
      }

      // Events — always fetch, independent of classes
      const { data: evts } = await supabase
        .from('events')
        .select('id, title, event_date, start_time, end_time, location, attended, organization_id, organizations(color)')
        .gte('event_date', start)
        .lte('event_date', end)

      for (const e of evts ?? []) {
        if (!e.event_date) continue
        const k = e.event_date as string
        const org = e.organizations as unknown as { color: string } | null
        const color = org?.color ?? '#64748b'
        const orgId = (e.organization_id as string | null) ?? null

        if (e.start_time) {
          newTimedEvents[k] = [
            ...(newTimedEvents[k] ?? []),
            {
              id: e.id,
              title: e.title,
              color,
              location: e.location,
              start_time: e.start_time as string,
              end_time: e.end_time as string | null,
              attended: e.attended,
              orgId,
            },
          ]
        } else {
          byDate[k] = [
            ...(byDate[k] ?? []),
            { id: e.id, type: 'event', title: e.title, color, orgId },
          ]
        }
      }

      setEvents(byDate)
      setTimedEvents(newTimedEvents)
      setTimedExams(newTimedExams)
    }

    load()
  }, [weekStart, blocks])

  // ── Filter helpers ─────────────────────────────────────────
  function isEventVisible(orgId: string | null): boolean {
    if (orgId === null) return showStandalone
    return !hiddenOrgs.has(orgId)
  }

  function isDayItemVisible(ev: DayEvent): boolean {
    if (ev.type === 'assignment') return showAssignments
    if (ev.type === 'exam') return showExams
    return isEventVisible(ev.orgId)
  }

  // ── Toggle helpers ─────────────────────────────────────────
  function toggleClass(id: string) {
    setHiddenClasses((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function toggleOrg(id: string) {
    setHiddenOrgs((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // ── Derived render values ──────────────────────────────────
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const nowTop = toPx(nowMin)
  const showNowLine = nowMin >= DAY_START * 60 && nowMin <= DAY_END * 60

  // All-day strip row only appears if there's at least one visible chip
  const hasAnyDayItems = days.some((d) =>
    (events[format(d, 'yyyy-MM-dd')] ?? []).some(isDayItemVisible)
  )

  return (
    <div className="flex h-full gap-4">

      {/* ── Filter panel ─────────────────────────────────── */}
      <div className="w-44 shrink-0 overflow-y-auto space-y-1 pt-0.5">

        {/* Classes */}
        {classItems.length > 0 && (
          <FilterSection
            label="Classes"
            expanded={expanded.classes}
            onToggle={() => setExpanded((s) => ({ ...s, classes: !s.classes }))}
          >
            {classItems.map((cls) => (
              <FilterItem
                key={cls.id}
                label={cls.name}
                color={cls.color}
                checked={!hiddenClasses.has(cls.id)}
                onToggle={() => toggleClass(cls.id)}
              />
            ))}
          </FilterSection>
        )}

        {/* Deadlines */}
        <FilterSection
          label="Deadlines"
          expanded={expanded.deadlines}
          onToggle={() => setExpanded((s) => ({ ...s, deadlines: !s.deadlines }))}
        >
          <FilterItem
            label="Exams"
            color="#ef4444"
            checked={showExams}
            onToggle={() => setShowExams((v) => !v)}
          />
          <FilterItem
            label="Assignments"
            color="#6366f1"
            checked={showAssignments}
            onToggle={() => setShowAssignments((v) => !v)}
          />
        </FilterSection>

        {/* Events */}
        <FilterSection
          label="Events"
          expanded={expanded.events}
          onToggle={() => setExpanded((s) => ({ ...s, events: !s.events }))}
        >
          {orgs.map((org) => (
            <FilterItem
              key={org.id}
              label={org.name}
              color={org.color}
              checked={!hiddenOrgs.has(org.id)}
              onToggle={() => toggleOrg(org.id)}
            />
          ))}
          <FilterItem
            label="Standalone"
            color="#64748b"
            checked={showStandalone}
            onToggle={() => setShowStandalone((v) => !v)}
          />
        </FilterSection>

      </div>

      {/* ── Calendar ─────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1 flex-col">

        {/* Week nav */}
        <div className="mb-3 flex items-center justify-between shrink-0">
          <p className="text-sm font-medium text-muted-foreground">{weekLabel(weekStart)}</p>
          <div className="flex items-center gap-2">
            <div className="flex items-center overflow-hidden rounded-lg border border-border">
              <button
                onClick={() => setWeekStart((w) => subWeeks(w, 1))}
                className="border-r border-border px-2.5 py-2 transition-colors hover:bg-accent"
                title="Previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setWeekStart((w) => addWeeks(w, 1))}
                className="px-2.5 py-2 transition-colors hover:bg-accent"
                title="Next week"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 }))}
              className="rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
            >
              Today
            </button>
          </div>
        </div>

        {/* Calendar shell */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card">

          {/* Day header columns */}
          <div className="flex shrink-0 border-b border-border bg-card">
            <div className="w-16 shrink-0 border-r border-border/50" />

            {days.map((day, i) => {
              const today = isToday(day)
              const dayKey = format(day, 'yyyy-MM-dd')
              const visibleChips = (events[dayKey] ?? []).filter(isDayItemVisible)
              return (
                <div key={i} className={cn('min-w-0 flex-1', i > 0 && 'border-l border-border')}>
                  {/* Date pill */}
                  <div className={cn('px-2 pb-2 pt-3 text-center', today && 'bg-primary/5')}>
                    <p className={cn('text-[10px] font-semibold uppercase tracking-widest', today ? 'text-primary' : 'text-muted-foreground')}>
                      {format(day, 'EEE')}
                    </p>
                    <div className={cn('mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors', today ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent')}>
                      {format(day, 'd')}
                    </div>
                  </div>

                  {/* All-day strip */}
                  {hasAnyDayItems && (
                    <div className={cn('min-h-[28px] border-t border-border/40 px-1 pb-1.5 pt-1', today && 'bg-primary/5')}>
                      <div className="space-y-0.5">
                        {visibleChips.map((ev) => (
                          <div
                            key={ev.id}
                            title={`${ev.type === 'exam' ? 'Exam' : ev.type === 'event' ? 'Event' : 'Assignment'}: ${ev.title}`}
                            className="cursor-default truncate rounded px-1.5 py-0.5 text-[10px] font-medium text-white"
                            style={{ backgroundColor: ev.color }}
                          >
                            {ev.type === 'exam' ? '⚑ ' : ev.type === 'event' ? '◆ ' : ''}
                            {ev.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Scrollable time grid */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            <div className="relative flex" style={{ height: TOTAL_HOURS * HOUR_HEIGHT }}>

              {/* Time gutter */}
              <div className="relative w-16 shrink-0 select-none border-r border-border/50">
                {HOURS.slice(1, -1).map((h) => (
                  <div
                    key={h}
                    className="absolute right-3 text-[10px] font-medium text-muted-foreground"
                    style={{ top: (h - DAY_START) * HOUR_HEIGHT - 8 }}
                  >
                    {fmtHour(h)}
                  </div>
                ))}
              </div>

              {/* Day columns */}
              {days.map((day, dayIdx) => {
                const today = isToday(day)
                const dow = day.getDay()
                const dateKey = format(day, 'yyyy-MM-dd')

                const visibleBlocks = blocks.filter(
                  (b) =>
                    b.day_of_week === dow &&
                    !hiddenClasses.has(b.classId) &&
                    blockVisibleInWeek(b, weekStart)
                )
                const visibleExams = showExams ? (timedExams[dateKey] ?? []) : []
                const visibleTimedEvents = (timedEvents[dateKey] ?? []).filter((e) =>
                  isEventVisible(e.orgId)
                )

                return (
                  <div
                    key={dayIdx}
                    className={cn(
                      'relative min-w-0 flex-1',
                      dayIdx > 0 && 'border-l border-border',
                      today && 'bg-primary/[0.03]'
                    )}
                  >
                    {/* Hour lines */}
                    {HOURS.map((h) => (
                      <div key={h} className="absolute inset-x-0 border-t border-border/60" style={{ top: (h - DAY_START) * HOUR_HEIGHT }} />
                    ))}

                    {/* Half-hour lines */}
                    {HOURS.slice(0, -1).map((h) => (
                      <div key={h + 0.5} className="absolute inset-x-0 border-t border-border/25" style={{ top: (h - DAY_START) * HOUR_HEIGHT + HOUR_HEIGHT / 2 }} />
                    ))}

                    {/* Current time indicator */}
                    {today && showNowLine && (
                      <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: nowTop }}>
                        <div className="-ml-1 h-2.5 w-2.5 shrink-0 rounded-full bg-red-500 shadow-sm" />
                        <div className="h-[2px] flex-1 bg-red-500" />
                      </div>
                    )}

                    {/* Class blocks */}
                    {visibleBlocks.map((block) => {
                      const startMin = timeToMinutes(block.start_time)
                      const endMin   = timeToMinutes(block.end_time)
                      const top    = toPx(startMin)
                      const height = ((endMin - startMin) / 60) * HOUR_HEIGHT
                      return (
                        <Link
                          key={block.id}
                          href={`/classes/${block.classId}`}
                          className="absolute inset-x-1 z-10 overflow-hidden rounded-lg px-2 py-1.5 shadow-sm transition-all hover:brightness-95 active:scale-[0.98]"
                          style={{ top, height: Math.max(height, 22), backgroundColor: block.color + 'e6', borderLeft: `3px solid ${block.color}` }}
                        >
                          <p className="truncate text-xs font-semibold leading-tight text-white">{block.className}</p>
                          {height >= 36 && <p className="mt-0.5 text-[10px] leading-tight text-white/80">{fmtTime(block.start_time)} – {fmtTime(block.end_time)}</p>}
                          {height >= 54 && block.location && <p className="mt-0.5 truncate text-[10px] leading-tight text-white/70">{block.location}</p>}
                        </Link>
                      )
                    })}

                    {/* Exam blocks */}
                    {visibleExams.map((exam) => {
                      const top    = toPx(timeToMinutes(exam.start_time))
                      const height = 2 * HOUR_HEIGHT
                      return (
                        <Link
                          key={exam.id}
                          href="/exams"
                          className="absolute inset-x-1 z-10 overflow-hidden rounded-lg px-2 py-1.5 shadow-sm transition-all hover:brightness-95 active:scale-[0.98]"
                          style={{ top, height: Math.max(height, 22), backgroundColor: exam.color + 'e6', borderLeft: `3px solid ${exam.color}` }}
                        >
                          <p className="truncate text-xs font-semibold leading-tight text-white">⚑ {exam.title}</p>
                          <p className="mt-0.5 text-[10px] leading-tight text-white/80">{fmtTime(exam.start_time)}</p>
                          {exam.location && <p className="mt-0.5 truncate text-[10px] leading-tight text-white/70">{exam.location}</p>}
                        </Link>
                      )
                    })}

                    {/* Event blocks */}
                    {visibleTimedEvents.map((event) => {
                      const startMin = timeToMinutes(event.start_time)
                      const endMin   = event.end_time ? timeToMinutes(event.end_time) : startMin + 60
                      const top    = toPx(startMin)
                      const height = ((endMin - startMin) / 60) * HOUR_HEIGHT
                      return (
                        <Link
                          key={event.id}
                          href="/events"
                          className={cn(
                            'absolute inset-x-1 z-10 overflow-hidden rounded-lg px-2 py-1.5 shadow-sm transition-all hover:brightness-95 active:scale-[0.98]',
                            event.attended && 'opacity-50'
                          )}
                          style={{ top, height: Math.max(height, 22), backgroundColor: event.color + 'e6', borderLeft: `3px solid ${event.color}` }}
                        >
                          <p className="truncate text-xs font-semibold leading-tight text-white">{event.title}</p>
                          {height >= 36 && <p className="mt-0.5 text-[10px] leading-tight text-white/80">{fmtTime(event.start_time)}{event.end_time && ` – ${fmtTime(event.end_time)}`}</p>}
                          {height >= 54 && event.location && <p className="mt-0.5 truncate text-[10px] leading-tight text-white/70">{event.location}</p>}
                        </Link>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Empty state hint */}
        {blocks.filter((b) => blockVisibleInWeek(b, weekStart)).length === 0 && (
          <p className="mt-4 text-center text-sm text-muted-foreground">
            No class schedules yet.{' '}
            <Link href="/classes" className="underline underline-offset-2 hover:text-foreground">
              Add schedule times to your classes
            </Link>{' '}
            to see them here.
          </p>
        )}
      </div>
    </div>
  )
}
