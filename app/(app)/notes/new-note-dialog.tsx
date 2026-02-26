'use client'

import { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Plus, FileText, FileUp, Loader2, CalendarIcon } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { createNote, createFileNote } from './actions'
import type { Class } from '@/lib/types'
import { cn } from '@/lib/utils'

const inputCls =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:opacity-50'

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
const MAX_SIZE = 50 * 1024 * 1024 // 50 MB

type NoteType = 'text' | 'file'

export function NewNoteDialog({
  classes,
  defaultClassId,
}: {
  classes: Pick<Class, 'id' | 'name'>[]
  defaultClassId?: string
}) {
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<NoteType>('text')
  const [title, setTitle] = useState('')
  const [classId, setClassId] = useState(defaultClassId ?? classes[0]?.id ?? '')
  const [file, setFile] = useState<File | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [noteDate, setNoteDate] = useState<Date>(new Date())
  const [datepickerOpen, setDatepickerOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function reset() {
    setType('text')
    setTitle('')
    setClassId(defaultClassId ?? classes[0]?.id ?? '')
    setFile(null)
    setError(null)
    setPending(false)
    setNoteDate(new Date())
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!ALLOWED_TYPES.includes(f.type)) {
      setError('Only PDFs and images (JPEG, PNG, GIF, WebP) are allowed')
      return
    }
    if (f.size > MAX_SIZE) {
      setError('File must be under 50 MB')
      return
    }
    setError(null)
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!title.trim()) { setError('Title is required'); return }
    if (!classId) { setError('Please select a class'); return }

    setPending(true)

    if (type === 'text') {
      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('class_id', classId)
      fd.append('note_date', format(noteDate, 'yyyy-MM-dd'))
      const result = await createNote(fd)
      if (result?.error) { setError(result.error); setPending(false) }
      // success → server action redirects, page navigates away
    } else {
      if (!file) { setError('Please select a file'); setPending(false); return }

      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setError('Not authenticated'); setPending(false); return }

      const path = `${user.id}/${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage
        .from('notes')
        .upload(path, file, { contentType: file.type })

      if (uploadError) { setError(uploadError.message); setPending(false); return }

      const { data: { publicUrl } } = supabase.storage.from('notes').getPublicUrl(path)

      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('class_id', classId)
      fd.append('file_url', publicUrl)
      fd.append('file_name', file.name)
      fd.append('file_type', file.type)
      fd.append('file_size', String(file.size))
      fd.append('note_date', format(noteDate, 'yyyy-MM-dd'))
      const result = await createFileNote(fd)
      if (result?.error) { setError(result.error); setPending(false) }
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset() }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1.5 h-4 w-4" />
          New Note
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Note</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-2">
            {([['text', 'Text Note', FileText], ['file', 'File Upload', FileUp]] as const).map(
              ([t, label, Icon]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setType(t); setFile(null); setError(null) }}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    type === t
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-border text-muted-foreground hover:bg-accent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              )
            )}
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="note-title">Title *</Label>
            <input
              id="note-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'text' ? 'Lecture 5 Notes' : 'Midterm Exam PDF'}
              className={inputCls}
            />
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Popover open={datepickerOpen} onOpenChange={setDatepickerOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(inputCls, 'flex items-center gap-2 text-left')}
                >
                  <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  {format(noteDate, 'MMM d, yyyy')}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={noteDate}
                  onSelect={(d) => { if (d) { setNoteDate(d); setDatepickerOpen(false) } }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Class */}
          {!defaultClassId && (
            <div className="space-y-1.5">
              <Label htmlFor="note-class">Class *</Label>
              <select
                id="note-class"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className={inputCls}
              >
                <option value="">Select a class…</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* File picker */}
          {type === 'file' && (
            <div className="space-y-1.5">
              <Label>File * (PDF or image, max 50 MB)</Label>
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`${inputCls} flex items-center gap-2 text-left ${!file && 'text-muted-foreground'}`}
              >
                <FileUp className="h-4 w-4 shrink-0" />
                {file ? file.name : 'Choose file…'}
              </button>
              {file && (
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(0)} KB · {file.type}
                </p>
              )}
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end">
            <Button type="submit" disabled={pending}>
              {pending ? (
                <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> {type === 'file' ? 'Uploading…' : 'Creating…'}</>
              ) : (
                'Create'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
