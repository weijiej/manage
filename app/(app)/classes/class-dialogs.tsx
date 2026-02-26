'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { createClass, updateClass, deleteClass } from './actions'
import type { Class, ClassSchedule, Semester, Teacher } from '@/lib/types'
import { cn } from '@/lib/utils'

export const CLASS_COLORS = [
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#3b82f6', // blue
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#eab308', // yellow
  '#f97316', // orange
  '#f43f5e', // rose
  '#ec4899', // pink
  '#64748b', // slate
]

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

// ── Color Picker ────────────────────────────────────────────────
function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CLASS_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onChange(color)}
          className={cn(
            'h-7 w-7 rounded-full border-2 transition-transform hover:scale-110',
            value === color ? 'border-foreground scale-110' : 'border-transparent'
          )}
          style={{ backgroundColor: color }}
          title={color}
        />
      ))}
    </div>
  )
}

// ── Schedule Builder ─────────────────────────────────────────────
// Each slot row is live — selecting days/times immediately updates the hidden
// input. No separate "Add" click is required before submitting the form.
type SlotRow = { id: string; days: number[]; start: string; end: string }

function emptySlot(): SlotRow {
  return { id: crypto.randomUUID(), days: [], start: '', end: '' }
}

function ScheduleBuilder({
  color,
  existingSchedules,
}: {
  color: string
  existingSchedules?: ClassSchedule[]
}) {
  const [slots, setSlots] = useState<SlotRow[]>([emptySlot()])

  function toggleDay(slotId: string, dayIndex: number) {
    setSlots((prev) =>
      prev.map((s) =>
        s.id !== slotId
          ? s
          : {
              ...s,
              days: s.days.includes(dayIndex)
                ? s.days.filter((d) => d !== dayIndex)
                : [...s.days, dayIndex].sort((a, b) => a - b),
            }
      )
    )
  }

  function updateTime(slotId: string, field: 'start' | 'end', value: string) {
    setSlots((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, [field]: value } : s))
    )
  }

  function addSlot() {
    setSlots((prev) => [...prev, emptySlot()])
  }

  function removeSlot(id: string) {
    setSlots((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev))
  }

  // Only include slots that are fully filled and valid
  const validSlots = slots
    .filter((s) => s.days.length > 0 && s.start && s.end && s.start < s.end)
    .flatMap((s) => s.days.map((d) => ({ day: d, start: s.start, end: s.end })))

  const schedulesJson = JSON.stringify(validSlots)

  return (
    <div className="space-y-2">
      {/* Hidden input — always present, always current */}
      <input type="hidden" name="schedules" value={schedulesJson} />

      {/* Existing slots read-only chips (edit mode) */}
      {existingSchedules && existingSchedules.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {existingSchedules.map((s) => (
            <span
              key={s.id}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-white"
              style={{ backgroundColor: color }}
            >
              {DAYS[s.day_of_week]} {formatTime(s.start_time)}–{formatTime(s.end_time)}
            </span>
          ))}
        </div>
      )}

      {/* Editable slot rows */}
      <div className="space-y-2">
        {slots.map((slot) => (
          <div key={slot.id} className="rounded-md border border-border p-3 space-y-2.5">
            {/* Day toggles */}
            <div className="flex items-center gap-1.5">
              {DAYS.map((d, di) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(slot.id, di)}
                  className={cn(
                    'h-8 w-8 rounded-full text-xs font-medium transition-colors',
                    slot.days.includes(di)
                      ? 'text-white'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  )}
                  style={slot.days.includes(di) ? { backgroundColor: color } : undefined}
                >
                  {d[0]}
                </button>
              ))}
              {/* Remove slot button (only when more than one row) */}
              {slots.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSlot(slot.id)}
                  className="ml-auto rounded p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  title="Remove this time slot"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Time inputs */}
            <div className="flex items-end gap-2">
              <div className="space-y-1 flex-1">
                <Label className="text-xs">Start</Label>
                <input
                  type="time"
                  value={slot.start}
                  onChange={(e) => updateTime(slot.id, 'start', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1 flex-1">
                <Label className="text-xs">End</Label>
                <input
                  type="time"
                  value={slot.end}
                  onChange={(e) => updateTime(slot.id, 'end', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            {/* Per-row validation hint */}
            {slot.days.length > 0 && slot.start && slot.end && slot.start >= slot.end && (
              <p className="text-xs text-destructive">End time must be after start time.</p>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addSlot}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        + Add another time slot
      </button>
    </div>
  )
}

// ── Class Form ──────────────────────────────────────────────────
function ClassForm({
  action,
  state,
  pending,
  teachers,
  semesters,
  cls,
  existingSchedules,
}: {
  action: (payload: FormData) => void
  state: { error: string } | { success: true } | null
  pending: boolean
  teachers: Teacher[]
  semesters: Semester[]
  cls?: Class
  existingSchedules?: ClassSchedule[]
}) {
  const [color, setColor] = useState(cls?.color ?? '#6366f1')

  return (
    <form action={action} className="space-y-4">
      {cls && <input type="hidden" name="id" value={cls.id} />}
      <input type="hidden" name="color" value={color} />

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="name">Class Name *</Label>
          <input
            id="name"
            name="name"
            required
            defaultValue={cls?.name ?? ''}
            placeholder="Introduction to Computer Science"
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="semester_id">Semester</Label>
          <select
            id="semester_id"
            name="semester_id"
            defaultValue={cls?.semester_id ?? ''}
            className={inputCls}
          >
            <option value="">No semester</option>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({format(parseISO(s.start_date), 'MMM d')}–{format(parseISO(s.end_date), 'MMM d, yyyy')})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="credits">Credits</Label>
          <input
            id="credits"
            name="credits"
            type="number"
            step="0.5"
            min="0"
            max="20"
            defaultValue={cls?.credits ?? ''}
            placeholder="3"
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="location">Location</Label>
          <input
            id="location"
            name="location"
            defaultValue={cls?.location ?? ''}
            placeholder="Room 101, Main Hall"
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="teacher_id">Teacher</Label>
          <select
            id="teacher_id"
            name="teacher_id"
            defaultValue={cls?.teacher_id ?? ''}
            className={inputCls}
          >
            <option value="">No teacher</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label>Color</Label>
          <ColorPicker value={color} onChange={setColor} />
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label>
            Schedule
            {cls && (
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                — adding new slots only; remove existing from the class detail page
              </span>
            )}
          </Label>
          <ScheduleBuilder color={color} existingSchedules={existingSchedules} />
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            name="description"
            rows={2}
            defaultValue={cls?.description ?? ''}
            placeholder="Optional notes about this class..."
            className={`${inputCls} resize-none`}
          />
        </div>
      </div>

      {state && 'error' in state && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : cls ? 'Save changes' : 'Add class'}
        </Button>
      </div>
    </form>
  )
}

// ── Create Class Dialog ─────────────────────────────────────────
export function CreateClassDialog({ teachers, semesters }: { teachers: Teacher[]; semesters: Semester[] }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(createClass, null)
  const prevPending = useRef(false)

  useEffect(() => {
    if (prevPending.current && !pending && state && 'success' in state) {
      setOpen(false)
    }
    prevPending.current = pending
  }, [pending, state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Class
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Class</DialogTitle>
        </DialogHeader>
        {open && (
          <ClassForm action={action} state={state} pending={pending} teachers={teachers} semesters={semesters} />
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Edit Class Dialog ───────────────────────────────────────────
export function EditClassDialog({
  cls,
  teachers,
  semesters,
  schedules,
}: {
  cls: Class
  teachers: Teacher[]
  semesters: Semester[]
  schedules?: ClassSchedule[]
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(updateClass, null)
  const prevPending = useRef(false)

  useEffect(() => {
    if (prevPending.current && !pending && state && 'success' in state) {
      setOpen(false)
    }
    prevPending.current = pending
  }, [pending, state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="Edit class"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Class</DialogTitle>
        </DialogHeader>
        {open && (
          <ClassForm
            action={action}
            state={state}
            pending={pending}
            teachers={teachers}
            semesters={semesters}
            cls={cls}
            existingSchedules={schedules}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Class Button ─────────────────────────────────────────
export function DeleteClassButton({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false)

  async function handleDelete() {
    if (
      !confirm(
        `Delete "${name}"? All assignments, exams, and notes for this class will also be deleted.`
      )
    )
      return
    setPending(true)
    await deleteClass(id)
  }

  return (
    <button
      onClick={handleDelete}
      disabled={pending}
      className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
      title="Delete class"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  )
}
