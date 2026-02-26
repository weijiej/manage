'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createNote(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const title = (formData.get('title') as string)?.trim()
  const class_id = formData.get('class_id') as string
  const note_date = (formData.get('note_date') as string) || null
  if (!title) return { error: 'Title is required' }
  if (!class_id) return { error: 'Class is required' }

  const { data, error } = await supabase
    .from('notes')
    .insert({ title, class_id, content: '', tags: [], note_date })
    .select('id')
    .single()

  if (error) return { error: error.message }
  revalidatePath('/notes')
  redirect(`/notes/${data.id}`)
}

export async function createFileNote(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const title = (formData.get('title') as string)?.trim()
  const class_id = formData.get('class_id') as string
  const file_url = formData.get('file_url') as string
  const file_name = formData.get('file_name') as string
  const file_type = formData.get('file_type') as string
  const file_size = Number(formData.get('file_size'))
  const note_date = (formData.get('note_date') as string) || null

  if (!title) return { error: 'Title is required' }
  if (!class_id) return { error: 'Class is required' }
  if (!file_url) return { error: 'File upload failed' }

  const { data, error } = await supabase
    .from('notes')
    .insert({ title, class_id, file_url, file_name, file_type, file_size, tags: [], note_date })
    .select('id')
    .single()

  if (error) return { error: error.message }
  revalidatePath('/notes')
  redirect(`/notes/${data.id}`)
}

export async function updateNote(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const id = formData.get('id') as string
  const title = (formData.get('title') as string)?.trim()
  const content = (formData.get('content') as string) ?? ''
  const tags: string[] = JSON.parse((formData.get('tags') as string) || '[]')
  const note_date = (formData.get('note_date') as string) || null

  if (!title) return { error: 'Title is required' }

  const { error } = await supabase
    .from('notes')
    .update({ title, content, tags, note_date })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/notes')
  revalidatePath(`/notes/${id}`)
  return { success: true as const }
}

export async function deleteNote(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: note } = await supabase
    .from('notes')
    .select('file_url')
    .eq('id', id)
    .single()

  if (note?.file_url) {
    const match = note.file_url.match(/\/notes\/(.+)$/)
    if (match?.[1]) {
      await supabase.storage.from('notes').remove([decodeURIComponent(match[1])])
    }
  }

  const { error } = await supabase.from('notes').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/notes')
  redirect('/notes')
}
