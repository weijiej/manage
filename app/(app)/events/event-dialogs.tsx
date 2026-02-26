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
import { createEvent, updateEvent, deleteEvent } from './actions'
import type { EventWithOrg, Organization } from '@/lib/types'
import { cn } from '@/lib/utils'

type OrgOption = Pick<Organization, 'id' | 'name' | 'color'>

const EVENT_CATEGORIES = [
  { value: 'meeting', label: 'Meeting' },
  { value: 'interview', label: 'Interview' },
  { value: 'social', label: 'Social' },
  { value: 'career', label: 'Career' },
  { value: 'sports', label: 'Sports' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'other', label: 'Other' },
]

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

// ── Date Picker ──────────────────────────────────────────────────
function DatePicker({
  name,
  defaultValue,
}: {
  name: string
  defaultValue?: string | null
}) {
  const [date, setDate] = useState<Date | undefined>(
    defaultValue ? parseISO(defaultValue) : undefined
  )
  const [open, setOpen] = useState(false)

  return (
    <div>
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

// ── Event Form ───────────────────────────────────────────────────
function EventForm({
  action,
  state,
  pending,
  orgs,
  item,
  defaultOrgId,
}: {
  action: (payload: FormData) => void
  state: { error: string } | { success: true } | null
  pending: boolean
  orgs: OrgOption[]
  item?: EventWithOrg
  defaultOrgId?: string
}) {
  return (
    <form action={action} className="space-y-4">
      {item && <input type="hidden" name="id" value={item.id} />}

      <div className="space-y-1.5">
        <Label htmlFor="title">Title *</Label>
        <input
          id="title"
          name="title"
          required
          defaultValue={item?.title ?? ''}
          placeholder="Team meeting, Interview at Acme, etc."
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            name="category"
            defaultValue={item?.category ?? 'other'}
            className={inputCls}
          >
            {EVENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="organization_id">Organization</Label>
          <select
            id="organization_id"
            name="organization_id"
            defaultValue={item?.organization_id ?? defaultOrgId ?? ''}
            className={inputCls}
          >
            <option value="">None / Standalone</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label>Date</Label>
          <DatePicker name="event_date" defaultValue={item?.event_date} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="location">Location</Label>
          <input
            id="location"
            name="location"
            defaultValue={item?.location ?? ''}
            placeholder="Room 101, Zoom, etc."
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="start_time">Start Time</Label>
          <input
            id="start_time"
            name="start_time"
            type="time"
            defaultValue={item?.start_time?.slice(0, 5) ?? ''}
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="end_time">End Time</Label>
          <input
            id="end_time"
            name="end_time"
            type="time"
            defaultValue={item?.end_time?.slice(0, 5) ?? ''}
            className={inputCls}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Notes</Label>
        <textarea
          id="description"
          name="description"
          rows={2}
          defaultValue={item?.description ?? ''}
          placeholder="Optional notes..."
          className={`${inputCls} resize-none`}
        />
      </div>

      {state && 'error' in state && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : item ? 'Save changes' : 'Add event'}
        </Button>
      </div>
    </form>
  )
}

// ── Create Event Dialog ──────────────────────────────────────────
export function CreateEventDialog({
  orgs,
  defaultOrgId,
}: {
  orgs: OrgOption[]
  defaultOrgId?: string
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(createEvent, null)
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
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          Add Event
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Event</DialogTitle>
        </DialogHeader>
        {open && (
          <EventForm
            action={action}
            state={state}
            pending={pending}
            orgs={orgs}
            defaultOrgId={defaultOrgId}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Edit Event Dialog ────────────────────────────────────────────
export function EditEventDialog({
  item,
  orgs,
}: {
  item: EventWithOrg
  orgs: OrgOption[]
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(updateEvent, null)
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
          title="Edit event"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
        </DialogHeader>
        {open && (
          <EventForm
            action={action}
            state={state}
            pending={pending}
            orgs={orgs}
            item={item}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Event Button ──────────────────────────────────────────
export function DeleteEventButton({ id, title }: { id: string; title: string }) {
  const [pending, setPending] = useState(false)

  async function handleDelete() {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return
    setPending(true)
    await deleteEvent(id)
  }

  return (
    <button
      onClick={handleDelete}
      disabled={pending}
      className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
      title="Delete event"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  )
}
