'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

// ── Teacher CRUD ────────────────────────────────────────────────

export async function createTeacher(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { error } = await supabase.from('teachers').insert({
    user_id: user.id,
    name: formData.get('name') as string,
    email: (formData.get('email') as string) || null,
    phone: (formData.get('phone') as string) || null,
    office_location: (formData.get('office_location') as string) || null,
    department: (formData.get('department') as string) || null,
    website: (formData.get('website') as string) || null,
    notes: (formData.get('notes') as string) || null,
  })

  if (error) return { error: error.message }
  revalidatePath('/teachers')
  return { success: true }
}

export async function updateTeacher(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id') as string
  const { error } = await supabase
    .from('teachers')
    .update({
      name: formData.get('name') as string,
      email: (formData.get('email') as string) || null,
      phone: (formData.get('phone') as string) || null,
      office_location: (formData.get('office_location') as string) || null,
      department: (formData.get('department') as string) || null,
      website: (formData.get('website') as string) || null,
      notes: (formData.get('notes') as string) || null,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/teachers')
  return { success: true }
}

export async function deleteTeacher(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('teachers')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/teachers')
  return {}
}

// ── Office Hours CRUD ───────────────────────────────────────────

export async function addOfficeHours(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const teacherId = formData.get('teacher_id') as string
  const dayRaw = formData.get('day_of_week') as string
  const startTime = formData.get('start_time') as string
  const endTime = formData.get('end_time') as string

  if (!startTime || !endTime || !dayRaw) return { error: 'All time fields are required.' }
  if (startTime >= endTime) return { error: 'End time must be after start time.' }

  const { error } = await supabase.from('office_hours').insert({
    teacher_id: teacherId,
    day_of_week: parseInt(dayRaw),
    start_time: startTime,
    end_time: endTime,
    location: (formData.get('location') as string) || null,
    notes: (formData.get('notes') as string) || null,
  })

  if (error) return { error: error.message }
  revalidatePath('/teachers')
  return { success: true }
}

export async function deleteOfficeHours(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('office_hours').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/teachers')
  return {}
}
