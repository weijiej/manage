import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import type { Note, Class } from '@/lib/types'
import { NoteEditor, FileNoteViewer } from './note-editor'

type NoteWithClass = Note & { classes: Pick<Class, 'id' | 'name' | 'color'> }

export default async function NotePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: note } = await supabase
    .from('notes')
    .select('*, classes(id, name, color)')
    .eq('id', id)
    .single()

  if (!note) notFound()

  // Verify ownership via the class
  const n = note as NoteWithClass
  if (!n.classes) notFound()

  const isFile = !!n.file_url

  return (
    <div className="h-full">
      {isFile ? (
        <FileNoteViewer note={n} />
      ) : (
        <NoteEditor note={n} className={n.classes.name} />
      )}
    </div>
  )
}
