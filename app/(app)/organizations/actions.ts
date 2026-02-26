'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

export async function createOrganization(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { error } = await supabase.from('organizations').insert({
    user_id: user.id,
    name: formData.get('name') as string,
    type: (formData.get('type') as string) || 'other',
    description: (formData.get('description') as string) || null,
    color: (formData.get('color') as string) || '#6366f1',
    website: (formData.get('website') as string) || null,
    location: (formData.get('location') as string) || null,
  })

  if (error) return { error: error.message }
  revalidatePath('/organizations')
  return { success: true }
}

export async function updateOrganization(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id') as string

  const { error } = await supabase
    .from('organizations')
    .update({
      name: formData.get('name') as string,
      type: (formData.get('type') as string) || 'other',
      description: (formData.get('description') as string) || null,
      color: (formData.get('color') as string) || '#6366f1',
      website: (formData.get('website') as string) || null,
      location: (formData.get('location') as string) || null,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/organizations')
  revalidatePath(`/organizations/${id}`)
  return { success: true }
}

export async function deleteOrganization(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('organizations')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/organizations')
  redirect('/organizations')
}
