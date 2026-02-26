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
import { Plus, Pencil, Trash2, Clock } from 'lucide-react'
import {
  createTeacher,
  updateTeacher,
  deleteTeacher,
  addOfficeHours,
  deleteOfficeHours,
} from './actions'
import type { Teacher, OfficeHours } from '@/lib/types'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

// ── Shared input className ──────────────────────────────────────
const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

// ── Teacher Form (shared create/edit) ───────────────────────────
function TeacherForm({
  action,
  state,
  pending,
  teacher,
}: {
  action: (payload: FormData) => void
  state: { error: string } | { success: true } | null
  pending: boolean
  teacher?: Teacher
}) {
  return (
    <form action={action} className="space-y-4">
      {teacher && <input type="hidden" name="id" value={teacher.id} />}

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="name">Name *</Label>
          <input
            id="name"
            name="name"
            required
            defaultValue={teacher?.name ?? ''}
            placeholder="Prof. Jane Smith"
            className={inputCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={teacher?.email ?? ''}
            placeholder="j.smith@university.edu"
            className={inputCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone</Label>
          <input
            id="phone"
            name="phone"
            defaultValue={teacher?.phone ?? ''}
            placeholder="+1 (555) 000-0000"
            className={inputCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="office_location">Office Location</Label>
          <input
            id="office_location"
            name="office_location"
            defaultValue={teacher?.office_location ?? ''}
            placeholder="Room 204, Science Hall"
            className={inputCls}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="department">Department</Label>
          <input
            id="department"
            name="department"
            defaultValue={teacher?.department ?? ''}
            placeholder="Computer Science"
            className={inputCls}
          />
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="website">Website</Label>
          <input
            id="website"
            name="website"
            type="url"
            defaultValue={teacher?.website ?? ''}
            placeholder="https://faculty.university.edu/jsmith"
            className={inputCls}
          />
        </div>
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="notes">Notes</Label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            defaultValue={teacher?.notes ?? ''}
            placeholder="Any additional notes..."
            className={`${inputCls} resize-none`}
          />
        </div>
      </div>

      {state && 'error' in state && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : teacher ? 'Save changes' : 'Add teacher'}
        </Button>
      </div>
    </form>
  )
}

// ── Create Teacher Dialog ───────────────────────────────────────
export function CreateTeacherDialog() {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(createTeacher, null)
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
          Add Teacher
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Teacher</DialogTitle>
        </DialogHeader>
        <TeacherForm action={action} state={state} pending={pending} />
      </DialogContent>
    </Dialog>
  )
}

// ── Edit Teacher Dialog ─────────────────────────────────────────
export function EditTeacherDialog({ teacher }: { teacher: Teacher }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(updateTeacher, null)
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
          title="Edit teacher"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Teacher</DialogTitle>
        </DialogHeader>
        <TeacherForm action={action} state={state} pending={pending} teacher={teacher} />
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Teacher Button ───────────────────────────────────────
export function DeleteTeacherButton({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return
    setPending(true)
    setError(null)
    const result = await deleteTeacher(id)
    if (result.error) {
      setError(result.error)
      setPending(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleDelete}
        disabled={pending}
        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
        title="Delete teacher"
      >
        <Trash2 className="h-4 w-4" />
      </button>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}

// ── Office Hours Dialog ─────────────────────────────────────────
export function OfficeHoursDialog({
  teacher,
  officeHours,
}: {
  teacher: Teacher
  officeHours: OfficeHours[]
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(addOfficeHours, null)
  const [deleteErrors, setDeleteErrors] = useState<Record<string, string>>({})
  const prevPending = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (prevPending.current && !pending && state && 'success' in state) {
      formRef.current?.reset()
    }
    prevPending.current = pending
  }, [pending, state])

  async function handleDeleteSlot(id: string) {
    const result = await deleteOfficeHours(id)
    if (result.error) {
      setDeleteErrors((prev) => ({ ...prev, [id]: result.error! }))
    } else {
      setDeleteErrors((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="Manage office hours"
        >
          <Clock className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Office Hours — {teacher.name}</DialogTitle>
        </DialogHeader>

        {/* Existing slots */}
        <div className="space-y-2">
          {officeHours.length === 0 && (
            <p className="text-sm text-muted-foreground">No office hours added yet.</p>
          )}
          {officeHours.map((oh) => (
            <div
              key={oh.id}
              className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
            >
              <div>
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
                {deleteErrors[oh.id] && (
                  <p className="text-xs text-destructive">{deleteErrors[oh.id]}</p>
                )}
              </div>
              <button
                onClick={() => handleDeleteSlot(oh.id)}
                className="ml-2 shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Add new slot */}
        <div className="border-t border-border pt-4">
          <p className="mb-3 text-sm font-medium text-foreground">Add time slot</p>
          <form ref={formRef} action={action} className="space-y-3">
            <input type="hidden" name="teacher_id" value={teacher.id} />
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="oh-day" className="text-xs">Day</Label>
                <select
                  id="oh-day"
                  name="day_of_week"
                  required
                  className={`${inputCls} text-xs`}
                >
                  <option value="">—</option>
                  {DAYS.map((d, i) => (
                    <option key={d} value={i}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="oh-start" className="text-xs">Start</Label>
                <input
                  id="oh-start"
                  name="start_time"
                  type="time"
                  required
                  className={`${inputCls} text-xs`}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="oh-end" className="text-xs">End</Label>
                <input
                  id="oh-end"
                  name="end_time"
                  type="time"
                  required
                  className={`${inputCls} text-xs`}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="oh-location" className="text-xs">Location (optional)</Label>
              <input
                id="oh-location"
                name="location"
                placeholder="e.g. Room 204"
                className={`${inputCls} text-xs`}
              />
            </div>
            {state && 'error' in state && (
              <p className="text-xs text-destructive">{state.error}</p>
            )}
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={pending}>
                {pending ? 'Adding…' : 'Add slot'}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
