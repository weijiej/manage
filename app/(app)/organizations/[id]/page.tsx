import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Globe, MapPin, CalendarDays, Check } from 'lucide-react'
import { format, parseISO, isAfter } from 'date-fns'
import type { Organization, OrgEvent } from '@/lib/types'
import { EditOrgDialog, DeleteOrgButton } from '../organization-dialogs'

const ORG_TYPE_LABELS: Record<string, string> = {
  club: 'Club',
  company: 'Company',
  team: 'Team',
  volunteer: 'Volunteer',
  sports: 'Sports',
  other: 'Other',
}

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

export default async function OrgDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: org }, { data: events }] = await Promise.all([
    supabase
      .from('organizations')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('events')
      .select('*')
      .eq('organization_id', id)
      .eq('user_id', user.id)
      .order('event_date', { ascending: true }),
  ])

  if (!org) notFound()

  const orgData = org as Organization
  const eventList = (events ?? []) as OrgEvent[]

  const now = new Date()
  const upcomingEvents = eventList.filter(
    (e) => !e.attended && e.event_date && isAfter(parseISO(e.event_date), now)
  )
  const attendedEvents = eventList.filter((e) => e.attended)

  return (
    <div className="mx-auto max-w-4xl px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: orgData.color }}
          />
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{orgData.name}</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
              <span
                className="inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                style={{ backgroundColor: orgData.color }}
              >
                {ORG_TYPE_LABELS[orgData.type] ?? 'Other'}
              </span>
              {orgData.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {orgData.location}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <EditOrgDialog org={orgData} />
          <DeleteOrgButton id={orgData.id} name={orgData.name} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="events">
            Events
            {eventList.length > 0 && (
              <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                {eventList.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── Overview tab ── */}
        <TabsContent value="overview" className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border border-border p-4">
              <p className="text-2xl font-semibold text-foreground">{eventList.length}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Total events</p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-2xl font-semibold text-foreground">{upcomingEvents.length}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Upcoming</p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="text-2xl font-semibold text-foreground">{attendedEvents.length}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Attended</p>
            </div>
          </div>

          {/* Info */}
          <section>
            <h2 className="mb-3 text-sm font-semibold text-foreground">Details</h2>
            <div className="rounded-lg border border-border divide-y divide-border">
              {orgData.description && (
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Description</p>
                  <p className="text-sm text-foreground">{orgData.description}</p>
                </div>
              )}
              {orgData.website && (
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Website</p>
                  <a
                    href={orgData.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {orgData.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {orgData.location && (
                <div className="px-4 py-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Location</p>
                  <p className="flex items-center gap-1.5 text-sm text-foreground">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    {orgData.location}
                  </p>
                </div>
              )}
              {!orgData.description && !orgData.website && !orgData.location && (
                <div className="px-4 py-3">
                  <p className="text-sm text-muted-foreground">No additional details.</p>
                </div>
              )}
            </div>
          </section>

          {/* Upcoming events preview */}
          {upcomingEvents.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-foreground">Upcoming Events</h2>
              <div className="space-y-2">
                {upcomingEvents.slice(0, 5).map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {event.event_date
                          ? format(parseISO(event.event_date), 'EEE, MMM d, yyyy')
                          : 'No date'}
                        {event.start_time && ` · ${formatTime(event.start_time)}`}
                        {event.location && ` · ${event.location}`}
                      </p>
                    </div>
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-medium text-white"
                      style={{ backgroundColor: orgData.color }}
                    >
                      {EVENT_CATEGORY_LABELS[event.category] ?? 'Other'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </TabsContent>

        {/* ── Events tab ── */}
        <TabsContent value="events">
          {eventList.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-16 text-center">
              <CalendarDays className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No events yet. Create an event and link it to this organization.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {eventList.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3"
                >
                  <div
                    className="h-8 w-1 shrink-0 rounded-full"
                    style={{ backgroundColor: orgData.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{event.title}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      <span>{EVENT_CATEGORY_LABELS[event.category] ?? 'Other'}</span>
                      {event.event_date && (
                        <>
                          <span>·</span>
                          <span>{format(parseISO(event.event_date), 'EEE, MMM d, yyyy')}</span>
                        </>
                      )}
                      {event.start_time && (
                        <>
                          <span>·</span>
                          <span>{formatTime(event.start_time)}</span>
                        </>
                      )}
                      {event.location && (
                        <>
                          <span>·</span>
                          <span>{event.location}</span>
                        </>
                      )}
                    </div>
                  </div>
                  {event.attended && (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
