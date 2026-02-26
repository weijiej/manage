'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

type ActionState = { error: string } | { success: true } | null

export async function createExam(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const examDateRaw = formData.get('exam_date') as string

  const { error } = await supabase.from('exams').insert({
    class_id: formData.get('class_id') as string,
    title: formData.get('title') as string,
    description: (formData.get('description') as string) || null,
    location: (formData.get('location') as string) || null,
    exam_date: examDateRaw ? new Date(examDateRaw).toISOString() : null,
  })

  if (error) return { error: error.message }
  revalidatePath('/exams')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function updateExam(
  _: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const examDateRaw = formData.get('exam_date') as string
  const id = formData.get('id') as string

  const { error } = await supabase
    .from('exams')
    .update({
      class_id: formData.get('class_id') as string,
      title: formData.get('title') as string,
      description: (formData.get('description') as string) || null,
      location: (formData.get('location') as string) || null,
      exam_date: examDateRaw ? new Date(examDateRaw).toISOString() : null,
    })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/exams')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function deleteExam(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase.from('exams').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/exams')
  revalidatePath('/dashboard')
  return {}
}

export async function markExamComplete(
  id: string,
  grade: number | null
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('exams')
    .update({ completed: true, grade })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/exams')
  revalidatePath('/dashboard')
  return {}
}

export async function markExamIncomplete(id: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('exams')
    .update({ completed: false, grade: null })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/exams')
  revalidatePath('/dashboard')
  return {}
}
