'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Trash2 } from 'lucide-react'
import { addScheduleSlot, deleteScheduleSlot } from '../actions'
import type { ClassSchedule } from '@/lib/types'
import { cn } from '@/lib/utils'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

export function ScheduleSection({
  classId,
  schedules,
  color,
}: {
  classId: string
  schedules: ClassSchedule[]
  color: string
}) {
  const [state, action, pending] = useActionState(addScheduleSlot, null)
  const [selectedDays, setSelectedDays] = useState<Set<number>>(new Set())
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const prevPending = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (prevPending.current && !pending && state && 'success' in state) {
      setSelectedDays(new Set())
      setStart('')
      setEnd('')
    }
    prevPending.current = pending
  }, [pending, state])

  function toggleDay(i: number) {
    setSelectedDays((prev) => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })
  }

  const sorted = [...schedules].sort(
    (a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)
  )

  async function handleDelete(id: string) {
    await deleteScheduleSlot(id, classId)
  }

  return (
    <div className="space-y-4">
      {/* Existing slots */}
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No schedule added yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {sorted.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-2 rounded-full py-1 pl-3 pr-1 text-sm font-medium text-white"
              style={{ backgroundColor: color }}
            >
              <span>
                {DAYS[s.day_of_week]} {formatTime(s.start_time)}–{formatTime(s.end_time)}
              </span>
              <button
                onClick={() => handleDelete(s.id)}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 hover:bg-white/40 transition-colors"
                title="Remove slot"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add slot form */}
      <form ref={formRef} action={action} className="rounded-md border border-border p-3 space-y-3">
        <input type="hidden" name="class_id" value={classId} />

        {/* Hidden inputs for selected days (one per day) */}
        {[...selectedDays].map((d) => (
          <input key={d} type="hidden" name="day_of_week" value={d} />
        ))}

        {/* Day toggles */}
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Days</p>
          <div className="flex gap-1.5">
            {DAYS.map((d, i) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDay(i)}
                className={cn(
                  'h-8 w-8 rounded-full text-xs font-medium transition-colors',
                  selectedDays.has(i)
                    ? 'text-white'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                )}
                style={selectedDays.has(i) ? { backgroundColor: color } : undefined}
              >
                {d[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Time inputs */}
        <div className="flex items-end gap-3">
          <div className="space-y-1 flex-1">
            <Label htmlFor="sched-start" className="text-xs">Start time</Label>
            <input
              id="sched-start"
              name="start_time"
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
              className={inputCls}
            />
          </div>
          <div className="space-y-1 flex-1">
            <Label htmlFor="sched-end" className="text-xs">End time</Label>
            <input
              id="sched-end"
              name="end_time"
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
              className={inputCls}
            />
          </div>
          <Button type="submit" size="sm" disabled={pending} className="shrink-0">
            {pending ? 'Adding…' : 'Add'}
          </Button>
        </div>

        {state && 'error' in state && (
          <p className="text-sm text-destructive">{state.error}</p>
        )}
      </form>
    </div>
  )
}
