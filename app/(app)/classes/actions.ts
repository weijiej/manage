'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

// ── Class CRUD ──────────────────────────────────────────────────

export async function createClass(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const creditsRaw = formData.get('credits') as string
  const teacherRaw = formData.get('teacher_id') as string

  const { data: cls, error } = await supabase
    .from('classes')
    .insert({
      user_id: user.id,
      name: formData.get('name') as string,
      semester_id: (formData.get('semester_id') as string) || null,
      credits: creditsRaw ? parseFloat(creditsRaw) : null,
      location: (formData.get('location') as string) || null,
      color: (formData.get('color') as string) || '#6366f1',
      description: (formData.get('description') as string) || null,
      teacher_id: teacherRaw || null,
    })
    .select('id')
    .single()

  if (error) return { error: error.message }

  // Insert any schedule slots added in the dialog
  const schedulesRaw = formData.get('schedules') as string
  if (schedulesRaw) {
    try {
      const slots = JSON.parse(schedulesRaw) as { day: number; start: string; end: string }[]
      if (slots.length > 0) {
        await supabase.from('class_schedules').insert(
          slots.map((s) => ({
            class_id: cls.id,
            day_of_week: s.day,
            start_time: s.start,
            end_time: s.end,
          }))
        )
      }
    } catch {
      // Ignore malformed schedule JSON
    }
  }

  revalidatePath('/classes')
  return { success: true }
}

export async function updateClass(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id') as string
  const creditsRaw = formData.get('credits') as string
  const teacherRaw = formData.get('teacher_id') as string

  const { error } = await supabase
    .from('classes')
    .update({
      name: formData.get('name') as string,
      semester_id: (formData.get('semester_id') as string) || null,
      credits: creditsRaw ? parseFloat(creditsRaw) : null,
      location: (formData.get('location') as string) || null,
      color: (formData.get('color') as string) || '#6366f1',
      description: (formData.get('description') as string) || null,
      teacher_id: teacherRaw || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  // Insert any new schedule slots added via the edit dialog
  const schedulesRaw = formData.get('schedules') as string
  if (schedulesRaw) {
    try {
      const slots = JSON.parse(schedulesRaw) as { day: number; start: string; end: string }[]
      if (slots.length > 0) {
        await supabase.from('class_schedules').insert(
          slots.map((s) => ({
            class_id: id,
            day_of_week: s.day,
            start_time: s.start,
            end_time: s.end,
          }))
        )
      }
    } catch {
      // Ignore malformed schedule JSON
    }
  }

  revalidatePath('/classes')
  revalidatePath(`/classes/${id}`)
  return { success: true }
}

export async function deleteClass(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('classes')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/classes')
  return {}
}

// ── Class Schedule CRUD ─────────────────────────────────────────

export async function addScheduleSlot(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const classId = formData.get('class_id') as string
  const days = formData.getAll('day_of_week') as string[]
  const startTime = formData.get('start_time') as string
  const endTime = formData.get('end_time') as string

  if (!days.length || !startTime || !endTime) return { error: 'Select at least one day and fill in the times.' }
  if (startTime >= endTime) return { error: 'End time must be after start time.' }

  const { error } = await supabase.from('class_schedules').insert(
    days.map((d) => ({
      class_id: classId,
      day_of_week: parseInt(d),
      start_time: startTime,
      end_time: endTime,
    }))
  )

  if (error) return { error: error.message }
  revalidatePath(`/classes/${classId}`)
  return { success: true }
}

export async function deleteScheduleSlot(
  id: string,
  classId: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('class_schedules').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath(`/classes/${classId}`)
  return {}
}
