'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

export async function createSemester(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const startDate = formData.get('start_date') as string
  const endDate = formData.get('end_date') as string

  if (!startDate || !endDate) return { error: 'Start and end dates are required.' }
  if (startDate > endDate) return { error: 'End date must be on or after start date.' }

  const { error } = await supabase.from('semesters').insert({
    user_id: user.id,
    name: formData.get('name') as string,
    start_date: startDate,
    end_date: endDate,
  })

  if (error) return { error: error.message }
  revalidatePath('/semesters')
  revalidatePath('/classes')
  return { success: true }
}

export async function updateSemester(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id') as string
  const startDate = formData.get('start_date') as string
  const endDate = formData.get('end_date') as string

  if (!startDate || !endDate) return { error: 'Start and end dates are required.' }
  if (startDate > endDate) return { error: 'End date must be on or after start date.' }

  const { error } = await supabase
    .from('semesters')
    .update({
      name: formData.get('name') as string,
      start_date: startDate,
      end_date: endDate,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/semesters')
  revalidatePath('/classes')
  return { success: true }
}

export async function deleteSemester(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('semesters')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/semesters')
  revalidatePath('/classes')
  return {}
}
