'use client'

import { useState } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { FileText, FileImage, File, Plus, Trash2, StickyNote, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { createNote, createFileNote, deleteNote } from './actions'
import type { Note } from '@/lib/types'

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
const MAX_SIZE = 50 * 1024 * 1024

type NoteType = 'text' | 'file'

function NoteTypeIcon({ note }: { note: Note }) {
  if (!note.file_url) return <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
  if (note.file_type?.startsWith('image/'))
    return <FileImage className="h-4 w-4 shrink-0 text-muted-foreground" />
  return <File className="h-4 w-4 shrink-0 text-muted-foreground" />
}

export function ClassNotesSection({
  classId,
  classColor,
  initialNotes,
}: {
  classId: string
  classColor: string
  initialNotes: Note[]
}) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<NoteType>('text')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function reset() {
    setType('text'); setTitle(''); setFile(null); setError(null); setPending(false)
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!ALLOWED_TYPES.includes(f.type)) { setError('Only PDFs and images are allowed'); return }
    if (f.size > MAX_SIZE) { setError('File must be under 50 MB'); return }
    setError(null)
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!title.trim()) { setError('Title is required'); return }
    setPending(true)

    if (type === 'text') {
      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('class_id', classId)
      const result = await createNote(fd)
      if (result?.error) { setError(result.error); setPending(false) }
    } else {
      if (!file) { setError('Please select a file'); setPending(false); return }
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('Not authenticated'); setPending(false); return }
      const path = `${user.id}/${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('notes').upload(path, file, { contentType: file.type })
      if (uploadError) { setError(uploadError.message); setPending(false); return }
      const { data: { publicUrl } } = supabase.storage.from('notes').getPublicUrl(path)
      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('class_id', classId)
      fd.append('file_url', publicUrl)
      fd.append('file_name', file.name)
      fd.append('file_type', file.type)
      fd.append('file_size', String(file.size))
      const result = await createFileNote(fd)
      if (result?.error) { setError(result.error); setPending(false) }
    }
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {initialNotes.length} {initialNotes.length === 1 ? 'note' : 'notes'}
        </p>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset() }}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus className="mr-1.5 h-3.5 w-3.5" /> New Note
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>New Note</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {([['text', 'Text Note', FileText], ['file', 'File Upload', File]] as const).map(
                  ([t, label, Icon]) => (
                    <button key={t} type="button" onClick={() => { setType(t); setFile(null); setError(null) }}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${type === t ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-accent'}`}
                    >
                      <Icon className="h-4 w-4" />{label}
                    </button>
                  )
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title" className={inputCls} />
              </div>
              {type === 'file' && (
                <div className="space-y-1.5">
                  <Label>File * (PDF or image, max 50 MB)</Label>
                  <input type="file" accept="application/pdf,image/*" onChange={handleFileChange}
                    className="w-full cursor-pointer rounded-md border border-input bg-background px-3 py-1.5 text-sm file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium"
                  />
                </div>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex justify-end">
                <Button type="submit" disabled={pending}>
                  {pending ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" />{type === 'file' ? 'Uploading…' : 'Creating…'}</> : 'Create'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Note list */}
      {initialNotes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-10 text-center">
          <StickyNote className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No notes for this class yet.</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {initialNotes.map((note) => (
            <NoteCard key={note.id} note={note} color={classColor} />
          ))}
        </div>
      )}
    </div>
  )
}

function NoteCard({ note, color }: { note: Note; color: string }) {
  const [deleting, setDeleting] = useState(false)

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault()
    if (!confirm(`Delete "${note.title}"?`)) return
    setDeleting(true)
    await deleteNote(note.id)
  }

  return (
    <Link
      href={`/notes/${note.id}`}
      className="group flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent/50"
    >
      <NoteTypeIcon note={note} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{note.title}</p>
        {note.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {note.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{tag}</span>
            ))}
          </div>
        )}
      </div>
      <p className="shrink-0 text-xs text-muted-foreground">{format(new Date(note.created_at), 'MMM d')}</p>
      <button onClick={handleDelete} disabled={deleting}
        className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 disabled:opacity-50"
        title="Delete note"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </Link>
  )
}
