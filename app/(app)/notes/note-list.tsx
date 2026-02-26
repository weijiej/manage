'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { FileText, FileImage, File, Search, Trash2, StickyNote } from 'lucide-react'
import { deleteNote } from './actions'
import { NewNoteDialog } from './new-note-dialog'
import type { Class, Note } from '@/lib/types'

export type NoteWithClass = Note & {
  classes: Pick<Class, 'id' | 'name' | 'color'>
}

function NoteIcon({ note }: { note: NoteWithClass }) {
  if (!note.file_url) return <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
  if (note.file_type?.startsWith('image/'))
    return <FileImage className="h-4 w-4 shrink-0 text-muted-foreground" />
  return <File className="h-4 w-4 shrink-0 text-muted-foreground" />
}

function NoteRow({ note }: { note: NoteWithClass }) {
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
      <NoteIcon note={note} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{note.title}</p>
        {note.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {note.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <p className="shrink-0 text-xs text-muted-foreground">
        {format(new Date(note.note_date ?? note.created_at), 'MMM d')}
      </p>

      <button
        onClick={handleDelete}
        disabled={deleting}
        className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 disabled:opacity-50"
        title="Delete note"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </Link>
  )
}

export function NoteList({
  notes,
  classes,
}: {
  notes: NoteWithClass[]
  classes: Pick<Class, 'id' | 'name'>[]
}) {
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | 'text' | 'file'>('all')
  const [tagFilter, setTagFilter] = useState<string>('')

  // Collect all unique tags
  const allTags = useMemo(
    () => [...new Set(notes.flatMap((n) => n.tags))].sort(),
    [notes]
  )

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (search && !n.title.toLowerCase().includes(search.toLowerCase())) return false
      if (classFilter !== 'all' && n.class_id !== classFilter) return false
      if (typeFilter === 'text' && n.file_url) return false
      if (typeFilter === 'file' && !n.file_url) return false
      if (tagFilter && !n.tags.includes(tagFilter)) return false
      return true
    })
  }, [notes, search, classFilter, typeFilter, tagFilter])

  // Group filtered notes by class
  const grouped = useMemo(() => {
    const map = new Map<string, { cls: NoteWithClass['classes']; notes: NoteWithClass[] }>()
    for (const note of filtered) {
      if (!map.has(note.class_id)) {
        map.set(note.class_id, { cls: note.classes, notes: [] })
      }
      map.get(note.class_id)!.notes.push(note)
    }
    return [...map.values()]
  }, [filtered])

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Notes</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </p>
        </div>
        <NewNoteDialog classes={classes} />
      </div>

      {/* Filter bar */}
      <div className="mb-5 flex flex-wrap gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes…"
            className="w-full rounded-md border border-input bg-background py-1.5 pl-8 pr-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Class filter */}
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        {/* Type filter */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All types</option>
          <option value="text">Text</option>
          <option value="file">File</option>
        </select>

        {/* Tag filter */}
        {allTags.length > 0 && (
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All tags</option>
            {allTags.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}
      </div>

      {/* Empty state */}
      {notes.length === 0 && (
        <div className="rounded-lg border border-dashed border-border py-16 text-center">
          <StickyNote className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No notes yet. Create one to get started.</p>
        </div>
      )}

      {filtered.length === 0 && notes.length > 0 && (
        <div className="rounded-lg border border-dashed border-border py-12 text-center">
          <p className="text-sm text-muted-foreground">No notes match your filters.</p>
        </div>
      )}

      {/* Grouped list */}
      <div className="space-y-6">
        {grouped.map(({ cls, notes: groupNotes }) => (
          <section key={cls.id}>
            <div className="mb-2 flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: cls.color }} />
              <Link
                href={`/classes/${cls.id}`}
                className="text-sm font-semibold text-foreground hover:underline"
              >
                {cls.name}
              </Link>
              <span className="text-xs text-muted-foreground">
                {groupNotes.length} {groupNotes.length === 1 ? 'note' : 'notes'}
              </span>
            </div>
            <div className="space-y-1.5">
              {groupNotes.map((note) => (
                <NoteRow key={note.id} note={note} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
