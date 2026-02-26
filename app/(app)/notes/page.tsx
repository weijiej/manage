import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Note, Class } from '@/lib/types'
import { NoteList, type NoteWithClass } from './note-list'

export default async function NotesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: classes } = await supabase
    .from('classes')
    .select('id, name, color')
    .eq('user_id', user.id)
    .order('name')

  const classList = (classes ?? []) as Pick<Class, 'id' | 'name' | 'color'>[]
  const classIds = classList.map((c) => c.id)

  const { data: notes } = classIds.length > 0
    ? await supabase
        .from('notes')
        .select('*, classes(id, name, color)')
        .in('class_id', classIds)
        .order('created_at', { ascending: false })
    : { data: [] }

  const noteList = (notes ?? []) as NoteWithClass[]

  return (
    <div className="mx-auto max-w-3xl px-8 py-8">
      <NoteList notes={noteList} classes={classList} />
    </div>
  )
}
