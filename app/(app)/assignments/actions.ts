'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

export async function createAssignment(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const dueDateRaw = formData.get('due_date') as string

  const { error } = await supabase.from('assignments').insert({
    class_id: formData.get('class_id') as string,
    title: formData.get('title') as string,
    description: (formData.get('description') as string) || null,
    due_date: dueDateRaw ? new Date(dueDateRaw).toISOString() : null,
  })

  if (error) return { error: error.message }
  revalidatePath('/assignments')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function updateAssignment(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const dueDateRaw = formData.get('due_date') as string
  const id = formData.get('id') as string

  const { error } = await supabase
    .from('assignments')
    .update({
      class_id: formData.get('class_id') as string,
      title: formData.get('title') as string,
      description: (formData.get('description') as string) || null,
      due_date: dueDateRaw ? new Date(dueDateRaw).toISOString() : null,
    })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/assignments')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function deleteAssignment(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('assignments').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/assignments')
  revalidatePath('/dashboard')
  return {}
}

export async function markAssignmentComplete(
  id: string,
  grade: number | null
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('assignments')
    .update({ completed: true, grade })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/assignments')
  revalidatePath('/dashboard')
  return {}
}

export async function markAssignmentIncomplete(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('assignments')
    .update({ completed: false, grade: null })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/assignments')
  revalidatePath('/dashboard')
  return {}
}
