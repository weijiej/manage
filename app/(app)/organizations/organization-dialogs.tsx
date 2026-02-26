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
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { createOrganization, updateOrganization, deleteOrganization } from './actions'
import type { Organization } from '@/lib/types'
import { cn } from '@/lib/utils'

const ORG_COLORS = [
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

const ORG_TYPES = [
  { value: 'club', label: 'Club' },
  { value: 'company', label: 'Company' },
  { value: 'team', label: 'Team' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'sports', label: 'Sports' },
  { value: 'other', label: 'Other' },
]

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

// ── Color Picker ─────────────────────────────────────────────────
function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ORG_COLORS.map((color) => (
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

// ── Org Form ─────────────────────────────────────────────────────
function OrgForm({
  action,
  state,
  pending,
  org,
}: {
  action: (payload: FormData) => void
  state: { error: string } | { success: true } | null
  pending: boolean
  org?: Organization
}) {
  const [color, setColor] = useState(org?.color ?? '#6366f1')

  return (
    <form action={action} className="space-y-4">
      {org && <input type="hidden" name="id" value={org.id} />}
      <input type="hidden" name="color" value={color} />

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="name">Name *</Label>
          <input
            id="name"
            name="name"
            required
            defaultValue={org?.name ?? ''}
            placeholder="Computer Science Club"
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            name="type"
            defaultValue={org?.type ?? 'other'}
            className={inputCls}
          >
            {ORG_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="location">Location</Label>
          <input
            id="location"
            name="location"
            defaultValue={org?.location ?? ''}
            placeholder="Student Union Room 101"
            className={inputCls}
          />
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="website">Website</Label>
          <input
            id="website"
            name="website"
            type="url"
            defaultValue={org?.website ?? ''}
            placeholder="https://example.com"
            className={inputCls}
          />
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label>Color</Label>
          <ColorPicker value={color} onChange={setColor} />
        </div>

        <div className="col-span-2 space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            name="description"
            rows={2}
            defaultValue={org?.description ?? ''}
            placeholder="Optional description..."
            className={`${inputCls} resize-none`}
          />
        </div>
      </div>

      {state && 'error' in state && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : org ? 'Save changes' : 'Add organization'}
        </Button>
      </div>
    </form>
  )
}

// ── Create Org Dialog ─────────────────────────────────────────────
export function CreateOrgDialog() {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(createOrganization, null)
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
          Add Organization
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Organization</DialogTitle>
        </DialogHeader>
        {open && <OrgForm action={action} state={state} pending={pending} />}
      </DialogContent>
    </Dialog>
  )
}

// ── Edit Org Dialog ───────────────────────────────────────────────
export function EditOrgDialog({ org }: { org: Organization }) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(updateOrganization, null)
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
          title="Edit organization"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Organization</DialogTitle>
        </DialogHeader>
        {open && <OrgForm action={action} state={state} pending={pending} org={org} />}
      </DialogContent>
    </Dialog>
  )
}

// ── Delete Org Button ─────────────────────────────────────────────
export function DeleteOrgButton({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    if (!confirm(`Delete "${name}"? All events for this organization will be unlinked.`)) return
    setPending(true)
    setError(null)
    const result = await deleteOrganization(id)
    if (result?.error) {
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
        title="Delete organization"
      >
        <Trash2 className="h-4 w-4" />
      </button>
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}
