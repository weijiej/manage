import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Globe, MapPin } from 'lucide-react'
import type { Organization, OrgEvent } from '@/lib/types'
import { CreateOrgDialog, EditOrgDialog, DeleteOrgButton } from './organization-dialogs'

const ORG_TYPE_LABELS: Record<string, string> = {
  club: 'Club',
  company: 'Company',
  team: 'Team',
  volunteer: 'Volunteer',
  sports: 'Sports',
  other: 'Other',
}

type OrgWithEvents = Organization & { events: OrgEvent[] }

export default async function OrganizationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: orgs } = await supabase
    .from('organizations')
    .select('*, events(id)')
    .eq('user_id', user.id)
    .order('name')

  const list = (orgs ?? []) as OrgWithEvents[]

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Organizations</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {list.length} {list.length === 1 ? 'organization' : 'organizations'}
          </p>
        </div>
        <CreateOrgDialog />
      </div>

      {/* Empty state */}
      {list.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">
            No organizations yet. Add one to get started.
          </p>
        </div>
      )}

      {/* Org grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((org) => (
          <div
            key={org.id}
            className="group flex flex-col gap-3 rounded-lg border border-border bg-card p-5 transition-colors hover:bg-accent/30"
          >
            {/* Top: color dot + name + type + actions */}
            <div className="flex items-start justify-between gap-2">
              <Link
                href={`/organizations/${org.id}`}
                className="flex items-center gap-2.5 min-w-0 flex-1"
              >
                <div
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: org.color }}
                />
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate hover:underline">
                    {org.name}
                  </p>
                  <span
                    className="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                    style={{ backgroundColor: org.color }}
                  >
                    {ORG_TYPE_LABELS[org.type] ?? 'Other'}
                  </span>
                </div>
              </Link>
              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <EditOrgDialog org={org} />
                <DeleteOrgButton id={org.id} name={org.name} />
              </div>
            </div>

            {/* Details */}
            <div className="space-y-1">
              {org.location && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {org.location}
                </p>
              )}
              {org.website && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  {org.website.replace(/^https?:\/\//, '')}
                </p>
              )}
              {org.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">{org.description}</p>
              )}
            </div>

            {/* Event count */}
            <div className="mt-auto border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{org.events.length}</span>{' '}
                {org.events.length === 1 ? 'event' : 'events'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
