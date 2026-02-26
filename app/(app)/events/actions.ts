'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

export async function createEvent(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const orgId = (formData.get('organization_id') as string) || null
  const eventDate = (formData.get('event_date') as string) || null
  const startTime = (formData.get('start_time') as string) || null
  const endTime = (formData.get('end_time') as string) || null

  const { error } = await supabase.from('events').insert({
    user_id: user.id,
    organization_id: orgId,
    title: formData.get('title') as string,
    description: (formData.get('description') as string) || null,
    category: (formData.get('category') as string) || 'other',
    event_date: eventDate,
    start_time: startTime,
    end_time: endTime,
    location: (formData.get('location') as string) || null,
  })

  if (error) return { error: error.message }
  revalidatePath('/events')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function updateEvent(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id') as string
  const orgId = (formData.get('organization_id') as string) || null
  const eventDate = (formData.get('event_date') as string) || null
  const startTime = (formData.get('start_time') as string) || null
  const endTime = (formData.get('end_time') as string) || null

  const { error } = await supabase
    .from('events')
    .update({
      organization_id: orgId,
      title: formData.get('title') as string,
      description: (formData.get('description') as string) || null,
      category: (formData.get('category') as string) || 'other',
      event_date: eventDate,
      start_time: startTime,
      end_time: endTime,
      location: (formData.get('location') as string) || null,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/events')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function deleteEvent(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/events')
  revalidatePath('/dashboard')
  return {}
}

export async function markAttended(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('events')
    .update({ attended: true })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/events')
  revalidatePath('/dashboard')
  return {}
}

export async function markUnattended(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('events')
    .update({ attended: false })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/events')
  revalidatePath('/dashboard')
  return {}
}
