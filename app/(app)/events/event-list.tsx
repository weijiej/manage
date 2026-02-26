'use client'

import { useState } from 'react'
import { Check, ChevronDown, ChevronRight, MapPin } from 'lucide-react'
import { format, isToday, parseISO, startOfDay } from 'date-fns'
import { cn } from '@/lib/utils'
import { markAttended, markUnattended } from './actions'
import { CreateEventDialog, EditEventDialog, DeleteEventButton } from './event-dialogs'
import type { EventWithOrg, Organization } from '@/lib/types'

type OrgOption = Pick<Organization, 'id' | 'name' | 'color'>

const EVENT_CATEGORY_LABELS: Record<string, string> = {
  meeting: 'Meeting',
  interview: 'Interview',
  social: 'Social',
  career: 'Career',
  sports: 'Sports',
  volunteer: 'Volunteer',
  other: 'Other',
}

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return m === 0 ? `${hour} ${period}` : `${hour}:${String(m).padStart(2, '0')} ${period}`
}

function formatDate(dateStr: string): string {
  const d = parseISO(dateStr)
  if (isToday(d)) return 'Today'
  return format(d, 'EEE, MMM d, yyyy')
}

function groupEvents(items: EventWithOrg[]) {
  const todayStart = startOfDay(new Date())
  const tomorrowStart = new Date(todayStart)
  tomorrowStart.setDate(tomorrowStart.getDate() + 1)

  return {
    today: items.filter(
      (e) =>
        !e.attended &&
        e.event_date &&
        parseISO(e.event_date) >= todayStart &&
        parseISO(e.event_date) < tomorrowStart
    ).sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? '')),
    upcoming: items.filter(
      (e) => !e.attended && e.event_date && parseISO(e.event_date) >= tomorrowStart
    ).sort((a, b) => parseISO(a.event_date!).getTime() - parseISO(b.event_date!).getTime()),
    past: items.filter(
      (e) => !e.attended && e.event_date && parseISO(e.event_date) < todayStart
    ).sort((a, b) => parseISO(b.event_date!).getTime() - parseISO(a.event_date!).getTime()),
    noDate: items.filter((e) => !e.attended && !e.event_date),
    attended: items.filter((e) => e.attended),
  }
}

// ── Event Row ────────────────────────────────────────────────────

function EventItem({
  item,
  orgs,
}: {
  item: EventWithOrg
  orgs: OrgOption[]
}) {
  const color = item.organizations?.color ?? '#64748b'
  const [toggling, setToggling] = useState(false)

  async function handleToggleAttended() {
    setToggling(true)
    if (item.attended) {
      await markUnattended(item.id)
    } else {
      await markAttended(item.id)
    }
    setToggling(false)
  }

  return (
    <div className="group flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent/30">
      {/* Color bar */}
      <div className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: color }} />

      {/* Attended toggle */}
      <button
        onClick={handleToggleAttended}
        disabled={toggling}
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          item.attended
            ? 'border-transparent bg-emerald-500 text-white'
            : 'border-muted-foreground/40 hover:border-emerald-500'
        )}
        title={item.attended ? 'Mark not attended' : 'Mark attended'}
      >
        {item.attended && <Check className="h-3 w-3" strokeWidth={3} />}
      </button>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-medium text-foreground',
            item.attended && 'line-through text-muted-foreground'
          )}
        >
          {item.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {item.organizations && (
            <span className="font-medium" style={{ color: item.attended ? undefined : color }}>
              {item.organizations.name}
            </span>
          )}
          <span
            className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
            style={{ backgroundColor: `${color}20`, color }}
          >
            {EVENT_CATEGORY_LABELS[item.category] ?? 'Other'}
          </span>
          {item.event_date && (
            <>
              <span>·</span>
              <span>{formatDate(item.event_date)}</span>
            </>
          )}
          {item.start_time && (
            <>
              <span>·</span>
              <span>{formatTime(item.start_time)}</span>
              {item.end_time && <span>–{formatTime(item.end_time)}</span>}
            </>
          )}
          {item.location && (
            <>
              <span>·</span>
              <span className="flex items-center gap-0.5">
                <MapPin className="h-3 w-3" />
                {item.location}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <EditEventDialog item={item} orgs={orgs} />
        <DeleteEventButton id={item.id} title={item.title} />
      </div>
    </div>
  )
}

// ── Group Section ────────────────────────────────────────────────

function GroupSection({
  label,
  labelColor,
  items,
  orgs,
  collapsible,
}: {
  label: string
  labelColor: string
  items: EventWithOrg[]
  orgs: OrgOption[]
  collapsible?: boolean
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
            <EventItem key={item.id} item={item} orgs={orgs} />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Component ───────────────────────────────────────────────

export function EventList({
  events,
  orgs,
}: {
  events: EventWithOrg[]
  orgs: OrgOption[]
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [orgFilter, setOrgFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const filtered = events.filter((e) => {
    if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase())) return false
    if (orgFilter !== 'all') {
      if (orgFilter === 'standalone') {
        if (e.organization_id !== null) return false
      } else {
        if (e.organization_id !== orgFilter) return false
      }
    }
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false
    return true
  })

  const groups = groupEvents(filtered)

  const allCategories = Array.from(new Set(events.map((e) => e.category))).sort()
  const hasOrgs = orgs.length > 0

  return (
    <>
      {/* Filter bar */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          placeholder="Search events..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring min-w-[180px]"
        />

        {hasOrgs && (
          <select
            value={orgFilter}
            onChange={(e) => setOrgFilter(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All organizations</option>
            <option value="standalone">Standalone</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        )}

        {allCategories.length > 1 && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All categories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {EVENT_CATEGORY_LABELS[c] ?? c}
              </option>
            ))}
          </select>
        )}

        <div className="ml-auto">
          <CreateEventDialog orgs={orgs} />
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">
            {events.length === 0
              ? 'No events yet. Add one to get started.'
              : 'No events match the current filter.'}
          </p>
        </div>
      )}

      {/* Grouped list */}
      <div className="space-y-6">
        <GroupSection
          label="Today"
          labelColor="#f59e0b"
          items={groups.today}
          orgs={orgs}
        />
        <GroupSection
          label="Upcoming"
          labelColor="var(--color-foreground, #111)"
          items={groups.upcoming}
          orgs={orgs}
        />
        <GroupSection
          label="Past"
          labelColor="var(--color-muted-foreground, #888)"
          items={groups.past}
          orgs={orgs}
          collapsible
        />
        <GroupSection
          label="No Date"
          labelColor="var(--color-muted-foreground, #888)"
          items={groups.noDate}
          orgs={orgs}
        />
        <GroupSection
          label="Attended"
          labelColor="#10b981"
          items={groups.attended}
          orgs={orgs}
          collapsible
        />
      </div>
    </>
  )
}
