'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Plus, Pencil, Trash2, CalendarIcon } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { createSemester, updateSemester, deleteSemester } from './actions'
import type { Semester } from '@/lib/types'
import { cn } from '@/lib/utils'

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

// ── Date Picker ──────────────────────────────────────────────────
function DatePicker({
  name,
  label,
  defaultValue,
}: {
  name: string
  label: string
  defaultValue?: string
}) {
  const [date, setDate] = useState<Date | undefined>(
    defaultValue ? parseISO(defaultValue) : undefined
  )
  const [open, setOpen] = useState(false)

  return (
    <div className="space-y-1.5">
      <Label>{label} *</Label>
      {/* Hidden input carries the value to the server action */}
      <input
        type="hidden"
        name={name}
        value={date ? format(date, 'yyyy-MM-dd') : ''}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              inputCls,
              'flex items-center gap-2 text-left',
              !date && 'text-muted-foreground'
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0" />
            {date ? format(date, 'MMM d, yyyy') : 'Pick a date'}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => { setDate(d); setOpen(false) }}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

// ── Semester Form ────────────────────────────────────────────────
function SemesterForm({
  action,
  state,
  pending,
  semester,
}: {
  action: (payload: FormData) => void
  state: { error: string } | { success: true } | null
  pending: boolean
  semester?: Semester
}) {
  return (
    <form action={action} className="space-y-4">
      {semester && <input type="hidden" name="id" value={semester.id} />}

      <div className="space-y-1.5">
        <Label htmlFor="sem-name">Name *</Label>
        <input
          id="sem-name"
          name="name"
          required
          defaultValue={semester?.name ?? ''}
          placeholder="Fall 2025"
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DatePicker
          name="start_date"
          label="Start Date"
          defaultValue={semester?.start_date}
        />
        <DatePicker
          name="end_date"
          label="End Date"
          defaultValue={semester?.end_date}
        />
      </div>

      {state && 'error' in state && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : semester ? 'Save changes' : 'Add semester'}
        </Button>
      </div>
    </form>
  )
}

// ── Create Dialog ────────────────────────────────────────────────
export function CreateSemesterDialog() {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(createSemester, null)
  const prevPending = useRef(false)

  useEffect(() => {
    if (prevPending.current && !pending && state && 'success' in state) setOpen(false)
    prevPending.current = pending
  }, [pending, state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Semester
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Semester</DialogTitle>
        </DialogHeader>
        {open && <SemesterForm action={action} state={state} pending={pending} />}
      </DialogContent>
    </Dialog>
  )
}

// ── Edit Dialog ──────────────────────────────────────────────────
export function EditSemesterDialog({ semester }: { semester: Semester }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(updateSemester, null)
  const prevPending = useRef(false)

  useEffect(() => {
    if (prevPending.current && !pending && state && 'success' in state) setOpen(false)
    prevPending.current = pending
  }, [pending, state])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="Edit semester"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Semester</DialogTitle>
        </DialogHeader>
        {open && (
          <SemesterForm action={action} state={state} pending={pending} semester={semester} />
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Button ────────────────────────────────────────────────
export function DeleteSemesterButton({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    if (!confirm(`Delete "${name}"? Classes assigned to this semester will be unassigned.`)) return
    setPending(true)
    const result = await deleteSemester(id)
    if (result.error) { setError(result.error); setPending(false) }
  }

  return (
    <div>
      <button
        onClick={handleDelete}
        disabled={pending}
        className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
        title="Delete semester"
      >
        <Trash2 className="h-4 w-4" />
      </button>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}
