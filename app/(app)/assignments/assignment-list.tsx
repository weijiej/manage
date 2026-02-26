'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Plus, Pencil, Trash2, Check, ChevronDown, ChevronRight } from 'lucide-react'
import { format, isToday, startOfDay, addDays } from 'date-fns'
import { cn } from '@/lib/utils'
import {
  createAssignment,
  updateAssignment,
  deleteAssignment,
  markAssignmentComplete,
  markAssignmentIncomplete,
} from './actions'
import type { Assignment } from '@/lib/types'

type ClassOption = { id: string; name: string; color: string }
type AssignmentRow = Assignment & { classes: ClassOption | null }

// ── Helpers ─────────────────────────────────────────────────────

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return ''
  return format(new Date(iso), "yyyy-MM-dd'T'HH:mm")
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (isToday(d)) return `Today · ${format(d, 'h:mm a')}`
  return format(d, 'EEE, MMM d · h:mm a')
}

function groupAssignments(items: AssignmentRow[]) {
  const todayStart = startOfDay(new Date())
  const tomorrowStart = startOfDay(addDays(new Date(), 1))

  return {
    overdue: items.filter(
      (a) => !a.completed && a.due_date && new Date(a.due_date) < todayStart
    ).sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime()),
    today: items.filter(
      (a) =>
        !a.completed &&
        a.due_date &&
        new Date(a.due_date) >= todayStart &&
        new Date(a.due_date) < tomorrowStart
    ).sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime()),
    upcoming: items.filter(
      (a) => !a.completed && a.due_date && new Date(a.due_date) >= tomorrowStart
    ).sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime()),
    noDate: items.filter((a) => !a.completed && !a.due_date),
    completed: items.filter((a) => a.completed),
  }
}

// ── Assignment Form ──────────────────────────────────────────────

function AssignmentForm({
  action,
  state,
  pending,
  classes,
  item,
  defaultClassId,
}: {
  action: (payload: FormData) => void
  state: { error: string } | { success: true } | null
  pending: boolean
  classes: ClassOption[]
  item?: AssignmentRow
  defaultClassId?: string
}) {
  return (
    <form action={action} className="space-y-4">
      {item && <input type="hidden" name="id" value={item.id} />}

      <div className="space-y-1.5">
        <Label htmlFor="class_id">Class *</Label>
        <select
          id="class_id"
          name="class_id"
          required
          defaultValue={item?.class_id ?? defaultClassId ?? ''}
          className={inputCls}
        >
          <option value="">Select a class</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">Title *</Label>
        <input
          id="title"
          name="title"
          required
          defaultValue={item?.title ?? ''}
          placeholder="Homework 3 — Arrays"
          className={inputCls}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="due_date">Due Date</Label>
        <input
          id="due_date"
          name="due_date"
          type="datetime-local"
          defaultValue={toDatetimeLocal(item?.due_date ?? null)}
          className={inputCls}
        />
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
          {pending ? 'Saving…' : item ? 'Save changes' : 'Add assignment'}
        </Button>
      </div>
    </form>
  )
}

// ── Assignment Row ───────────────────────────────────────────────

function AssignmentItem({
  item,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
}: {
  item: AssignmentRow
  onComplete: (item: AssignmentRow) => void
  onUncomplete: (id: string) => void
  onEdit: (item: AssignmentRow) => void
  onDelete: (id: string, title: string) => void
}) {
  const color = item.classes?.color ?? '#6366f1'

  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent/30">
      {/* Color bar */}
      <div className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} />

      {/* Complete toggle */}
      <button
        onClick={() =>
          item.completed ? onUncomplete(item.id) : onComplete(item)
        }
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          item.completed
            ? 'border-transparent bg-emerald-500 text-white'
            : 'border-muted-foreground/40 hover:border-emerald-500'
        )}
        title={item.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {item.completed && <Check className="h-3 w-3" strokeWidth={3} />}
      </button>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-medium text-foreground',
            item.completed && 'line-through text-muted-foreground'
          )}
        >
          {item.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span
            className="font-medium"
            style={{ color: item.completed ? undefined : color }}
          >
            {item.classes?.name ?? '—'}
          </span>
          {item.due_date && (
            <>
              <span>·</span>
              <span>{formatDate(item.due_date)}</span>
            </>
          )}
          {item.description && (
            <>
              <span>·</span>
              <span className="truncate max-w-xs">{item.description}</span>
            </>
          )}
        </div>
      </div>

      {/* Grade (completed) */}
      {item.completed && (
        <div className="shrink-0 text-right">
          {item.grade !== null ? (
            <span className="text-sm font-semibold text-foreground">{item.grade}%</span>
          ) : (
            <span className="text-xs text-muted-foreground">No grade</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          onClick={() => onEdit(item)}
          className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          title="Edit"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete(item.id, item.title)}
          className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

// ── Group Section ────────────────────────────────────────────────

function GroupSection({
  label,
  labelColor,
  items,
  collapsible,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
}: {
  label: string
  labelColor: string
  items: AssignmentRow[]
  collapsible?: boolean
  onComplete: (item: AssignmentRow) => void
  onUncomplete: (id: string) => void
  onEdit: (item: AssignmentRow) => void
  onDelete: (id: string, title: string) => void
}) {
  const [expanded, setExpanded] = useState(!collapsible)

  if (items.length === 0) return null

  return (
    <div className="space-y-1.5">
      <button
        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide"
        style={{ color: labelColor }}
        onClick={() => collapsible && setExpanded((e) => !e)}
      >
        {collapsible &&
          (expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          ))}
        {label}
        <span className="ml-1 rounded-full bg-current/10 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
          {items.length}
        </span>
      </button>

      {expanded && (
        <div className="space-y-1.5">
          {items.map((item) => (
            <AssignmentItem
              key={item.id}
              item={item}
              onComplete={onComplete}
              onUncomplete={onUncomplete}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────

export function AssignmentList({
  assignments,
  classes,
}: {
  assignments: AssignmentRow[]
  classes: ClassOption[]
}) {
  // Filter state
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [classFilter, setClassFilter] = useState('all')

  // Dialog state
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<AssignmentRow | null>(null)
  const [completing, setCompleting] = useState<AssignmentRow | null>(null)
  const [gradeInput, setGradeInput] = useState('')
  const [completeError, setCompleteError] = useState('')
  const [completePending, setCompletePending] = useState(false)

  // Form actions
  const [createState, createAction, createPending] = useActionState(createAssignment, null)
  const [editState, editAction, editPending] = useActionState(updateAssignment, null)
  const prevCreatePending = useRef(false)
  const prevEditPending = useRef(false)

  useEffect(() => {
    if (prevCreatePending.current && !createPending && createState && 'success' in createState) {
      setCreating(false)
    }
    prevCreatePending.current = createPending
  }, [createPending, createState])

  useEffect(() => {
    if (prevEditPending.current && !editPending && editState && 'success' in editState) {
      setEditing(null)
    }
    prevEditPending.current = editPending
  }, [editPending, editState])

  // Handlers
  async function handleMarkComplete() {
    if (!completing) return
    setCompleteError('')
    setCompletePending(true)
    const grade = gradeInput.trim() ? parseFloat(gradeInput) : null
    if (grade !== null && (isNaN(grade) || grade < 0 || grade > 100)) {
      setCompleteError('Grade must be between 0 and 100.')
      setCompletePending(false)
      return
    }
    const result = await markAssignmentComplete(completing.id, grade)
    setCompletePending(false)
    if (result.error) {
      setCompleteError(result.error)
    } else {
      setCompleting(null)
      setGradeInput('')
    }
  }

  async function handleUncomplete(id: string) {
    await markAssignmentIncomplete(id)
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Delete "${title}"?`)) return
    await deleteAssignment(id)
  }

  // Filter
  const filtered = assignments.filter((a) => {
    if (classFilter !== 'all' && a.class_id !== classFilter) return false
    if (statusFilter === 'pending') return !a.completed
    if (statusFilter === 'completed') return a.completed
    return true
  })

  const groups = groupAssignments(filtered)
  const pendingCount = assignments.filter((a) => !a.completed).length
  const completedCount = assignments.filter((a) => a.completed).length

  return (
    <>
      {/* Filter bar */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {/* Status tabs */}
        <div className="flex rounded-lg border border-border p-0.5 text-sm">
          {(
            [
              { key: 'all', label: `All (${assignments.length})` },
              { key: 'pending', label: `Pending (${pendingCount})` },
              { key: 'completed', label: `Completed (${completedCount})` },
            ] as const
          ).map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={cn(
                'rounded-md px-3 py-1.5 font-medium transition-colors',
                statusFilter === key
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Class filter */}
        {classes.length > 1 && (
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        <div className="ml-auto">
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Assignment
          </Button>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">
            {assignments.length === 0
              ? 'No assignments yet. Add one to get started.'
              : 'No assignments match the current filter.'}
          </p>
        </div>
      )}

      {/* Grouped list */}
      <div className="space-y-6">
        <GroupSection
          label="Overdue"
          labelColor="var(--color-destructive, #ef4444)"
          items={groups.overdue}
          onComplete={setCompleting}
          onUncomplete={handleUncomplete}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
        <GroupSection
          label="Due Today"
          labelColor="#f59e0b"
          items={groups.today}
          onComplete={setCompleting}
          onUncomplete={handleUncomplete}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
        <GroupSection
          label="Upcoming"
          labelColor="var(--color-foreground, #111)"
          items={groups.upcoming}
          onComplete={setCompleting}
          onUncomplete={handleUncomplete}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
        <GroupSection
          label="No Due Date"
          labelColor="var(--color-muted-foreground, #888)"
          items={groups.noDate}
          onComplete={setCompleting}
          onUncomplete={handleUncomplete}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
        <GroupSection
          label="Completed"
          labelColor="#10b981"
          items={groups.completed}
          collapsible
          onComplete={setCompleting}
          onUncomplete={handleUncomplete}
          onEdit={setEditing}
          onDelete={handleDelete}
        />
      </div>

      {/* Create dialog */}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Assignment</DialogTitle>
          </DialogHeader>
          {creating && (
            <AssignmentForm
              action={createAction}
              state={createState}
              pending={createPending}
              classes={classes}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Assignment</DialogTitle>
          </DialogHeader>
          {editing && (
            <AssignmentForm
              action={editAction}
              state={editState}
              pending={editPending}
              classes={classes}
              item={editing}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Mark complete dialog */}
      <Dialog
        open={!!completing}
        onOpenChange={(o) => {
          if (!o) { setCompleting(null); setGradeInput(''); setCompleteError('') }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Mark Complete</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{completing?.title}</span>
              {completing?.classes && (
                <> · {completing.classes.name}</>
              )}
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="grade-input">Grade (optional, 0–100)</Label>
              <input
                id="grade-input"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={gradeInput}
                onChange={(e) => setGradeInput(e.target.value)}
                placeholder="e.g. 92"
                className={inputCls}
                autoFocus
              />
            </div>
            {completeError && (
              <p className="text-sm text-destructive">{completeError}</p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => { setCompleting(null); setGradeInput(''); setCompleteError('') }}
              >
                Cancel
              </Button>
              <Button onClick={handleMarkComplete} disabled={completePending}>
                {completePending ? 'Saving…' : 'Mark Complete'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
