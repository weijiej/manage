import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { EventWithOrg, Organization } from '@/lib/types'
import { EventList } from './event-list'

export default async function EventsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: events }, { data: orgs }] = await Promise.all([
    supabase
      .from('events')
      .select('*, organizations(id, name, color)')
      .eq('user_id', user.id)
      .order('event_date', { ascending: true, nullsFirst: false }),
    supabase
      .from('organizations')
      .select('id, name, color')
      .eq('user_id', user.id)
      .order('name'),
  ])

  const eventList = (events ?? []) as EventWithOrg[]
  const orgList = (orgs ?? []) as Pick<Organization, 'id' | 'name' | 'color'>[]

  return (
    <div className="mx-auto max-w-4xl px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Events</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {eventList.length} {eventList.length === 1 ? 'event' : 'events'}
        </p>
      </div>

      <EventList events={eventList} orgs={orgList} />
    </div>
  )
}
