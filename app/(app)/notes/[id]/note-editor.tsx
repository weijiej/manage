'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft, Save, Trash2, CheckCircle2, AlertCircle, Loader2, Download, CalendarIcon, FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { updateNote, deleteNote } from '../actions'
import type { Note, Class } from '@/lib/types'
import { format, parseISO } from 'date-fns'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { marked } from 'marked'

// ── Markdown + LaTeX renderer ─────────────────────────────────
function renderContent(raw: string): string {
  if (!raw.trim()) return '<p class="text-muted-foreground text-sm">Nothing to preview yet.</p>'

  // Replace $$...$$ (display math) with unique placeholders
  const display: string[] = []
  let s = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, math) => {
    display.push(
      katex.renderToString(math.trim(), { displayMode: true, throwOnError: false })
    )
    return `%%D${display.length - 1}%%`
  })

  // Replace $...$ (inline math) with unique placeholders
  const inline: string[] = []
  s = s.replace(/\$([^$\n]+?)\$/g, (_, math) => {
    inline.push(
      katex.renderToString(math.trim(), { displayMode: false, throwOnError: false })
    )
    return `%%I${inline.length - 1}%%`
  })

  // Convert to HTML via marked
  let html = marked.parse(s) as string

  // Restore math
  display.forEach((r, i) => { html = html.replaceAll(`%%D${i}%%`, r) })
  inline.forEach((r, i) => { html = html.replaceAll(`%%I${i}%%`, r) })

  return html
}

// ── Tag input ─────────────────────────────────────────────────
function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [input, setInput] = useState('')

  function commit(raw: string) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, '-')
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setInput('')
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
        >
          {tag}
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            className="ml-0.5 hover:text-foreground leading-none"
          >
            ×
          </button>
        </span>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit(input) }
          if (e.key === 'Backspace' && !input && tags.length > 0) onChange(tags.slice(0, -1))
        }}
        onBlur={() => { if (input) commit(input) }}
        placeholder={tags.length === 0 ? 'Add tags…' : ''}
        className="min-w-[80px] bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
      />
    </div>
  )
}

// ── Text Note Editor ──────────────────────────────────────────
export function NoteEditor({
  note,
  className,
}: {
  note: Note & { classes: Pick<Class, 'id' | 'name' | 'color'> }
  className: string
}) {
  const [title, setTitle] = useState(note.title)
  const [content, setContent] = useState(note.content ?? '')
  const [tags, setTags] = useState<string[]>(note.tags ?? [])
  const [noteDate, setNoteDate] = useState<Date>(
    note.note_date ? parseISO(note.note_date) : new Date(note.created_at)
  )
  const [datepickerOpen, setDatepickerOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [generatingPDF, setGeneratingPDF] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const mountedRef = useRef(false)
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Set mounted after first render so initial state doesn't mark dirty
  useEffect(() => { mountedRef.current = true }, [])

  // Mark dirty only after mount (i.e. on actual user changes)
  useEffect(() => {
    if (!mountedRef.current) return
    setDirty(true)
  }, [title, content, tags, noteDate])

  const preview = useMemo(() => renderContent(content), [content])

  const handleSave = useCallback(async () => {
    setSaving(true)
    setSaveError(null)
    const fd = new FormData()
    fd.append('id', note.id)
    fd.append('title', title)
    fd.append('content', content)
    fd.append('tags', JSON.stringify(tags))
    fd.append('note_date', format(noteDate, 'yyyy-MM-dd'))
    const result = await updateNote(fd)
    setSaving(false)
    if (result && 'error' in result) {
      setSaveError(result.error ?? 'Unknown error')
    } else {
      setDirty(false)
      setSavedAt(new Date())
    }
  }, [note.id, title, content, tags, noteDate])

  // Autosave 2s after the last change
  useEffect(() => {
    if (!dirty || saving) return
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = setTimeout(handleSave, 2000)
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    }
  }, [dirty, saving, handleSave])

  // Cmd/Ctrl + S to save immediately
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
        handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSave])

  async function handleDelete() {
    if (!confirm(`Delete "${note.title}"? This cannot be undone.`)) return
    await deleteNote(note.id)
  }

  async function handleDownloadPDF() {
    setGeneratingPDF(true)
    try {
      const [{ toCanvas }, { default: jsPDF }] = await Promise.all([
        import('html-to-image'),
        import('jspdf'),
      ])

      // Wrap in a zero-size fixed div so the user never sees the render.
      // The container itself must NOT use position:fixed with negative coords —
      // html-to-image inlines computed position styles onto the SVG clone, which
      // would place the content at -9999px inside the canvas (blank output).
      const wrapper = document.createElement('div')
      wrapper.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;overflow:hidden;pointer-events:none;'

      const container = document.createElement('div')
      Object.assign(container.style, {
        position: 'relative',
        width: '794px',
        padding: '60px 72px',
        background: '#ffffff',
        color: '#111111',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        fontSize: '14px',
        lineHeight: '1.75',
        boxSizing: 'border-box',
      })

      const tagLine = tags.length > 0 ? ` · ${tags.join(', ')}` : ''
      container.innerHTML = `
        <div style="margin-bottom:24px;padding-bottom:16px;border-bottom:2px solid #e5e5e5;">
          <h1 style="font-size:24px;font-weight:700;margin:0 0 6px;color:#111;">${title}</h1>
          <p style="font-size:12px;color:#777;margin:0;">${note.classes.name} · ${format(noteDate, 'MMMM d, yyyy')}${tagLine}</p>
        </div>
        <div class="note-preview" style="color:#111;">${preview}</div>
      `
      wrapper.appendChild(container)
      document.body.appendChild(wrapper)

      // Force layout so clientHeight is computed before html-to-image reads it
      void container.offsetHeight

      const canvas = await toCanvas(container, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      })

      document.body.removeChild(wrapper)

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const pageW = pdf.internal.pageSize.getWidth()
      const pageH = pdf.internal.pageSize.getHeight()
      const imgW = pageW
      const imgH = (canvas.height / canvas.width) * imgW

      let page = 0
      let yOffset = 0
      while (yOffset < imgH) {
        if (page > 0) pdf.addPage()
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, -yOffset, imgW, imgH)
        yOffset += pageH
        page++
      }

      pdf.save(`${title || 'note'}.pdf`)
    } catch (err) {
      console.error('PDF generation failed', err)
    } finally {
      setGeneratingPDF(false)
    }
  }

  // Tab key inserts spaces in textarea
  function handleTab(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Tab') return
    e.preventDefault()
    const ta = textareaRef.current!
    const { selectionStart: s, selectionEnd: end } = ta
    const next = content.slice(0, s) + '  ' + content.slice(end)
    setContent(next)
    requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2 })
  }

  return (
    <div className="flex h-full flex-col">
      {/* ── Header ──────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-6 py-3">
        <Link
          href="/notes"
          className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 bg-transparent text-base font-semibold text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Untitled"
        />

        {/* Save status */}
        <div className="shrink-0 flex items-center gap-1.5 text-xs text-muted-foreground">
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {!saving && saveError && (
            <span className="flex items-center gap-1 text-destructive">
              <AlertCircle className="h-3.5 w-3.5" /> {saveError}
            </span>
          )}
          {!saving && !saveError && savedAt && !dirty && (
            <span className="flex items-center gap-1 text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </span>
          )}
          {!saving && dirty && !saveError && (
            <span className="text-muted-foreground">Saving in 2s…</span>
          )}
        </div>

        <Button size="sm" onClick={handleSave} disabled={saving || !dirty}>
          <Save className="mr-1.5 h-3.5 w-3.5" />
          Save
        </Button>

        <button
          onClick={handleDownloadPDF}
          disabled={generatingPDF}
          className="shrink-0 rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
          title="Download as PDF"
        >
          {generatingPDF
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : <FileDown className="h-4 w-4" />}
        </button>

        <button
          onClick={handleDelete}
          className="shrink-0 rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          title="Delete note"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* ── Tag bar ─────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-6 py-2">
        <span className="text-xs font-medium text-muted-foreground">Tags</span>
        <div className="flex-1">
          <TagInput tags={tags} onChange={(t) => setTags(t)} />
        </div>
        <div className="shrink-0 flex items-center gap-1.5 border-l border-border pl-3">
          <span className="text-xs font-medium text-muted-foreground">Date</span>
          <Popover open={datepickerOpen} onOpenChange={setDatepickerOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-foreground hover:bg-accent transition-colors"
              >
                <CalendarIcon className="h-3 w-3 text-muted-foreground" />
                {format(noteDate, 'MMM d, yyyy')}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={noteDate}
                onSelect={(d) => { if (d) { setNoteDate(d); setDatepickerOpen(false) } }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* ── Split pane ──────────────────────────────────── */}
      <div className="flex min-h-0 flex-1">
        {/* Write pane */}
        <div className="flex flex-1 flex-col border-r border-border">
          <div className="shrink-0 border-b border-border/50 px-4 py-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Markdown · LaTeX
            </span>
          </div>
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleTab}
            placeholder={`Start writing...\n\nMarkdown and LaTeX are supported:\n# Heading\n**bold**, *italic*\n\nInline math: $E = mc^2$\n\nDisplay math:\n$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$`}
            className="flex-1 resize-none bg-background px-5 py-4 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
            spellCheck={false}
          />
        </div>

        {/* Preview pane */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="shrink-0 border-b border-border/50 px-4 py-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Preview
            </span>
          </div>
          <div
            className="note-preview flex-1 overflow-y-auto px-6 py-4 text-sm text-foreground"
            dangerouslySetInnerHTML={{ __html: preview }}
          />
        </div>
      </div>
    </div>
  )
}

// ── File Note Viewer ──────────────────────────────────────────
export function FileNoteViewer({
  note,
}: {
  note: Note & { classes: Pick<Class, 'id' | 'name' | 'color'> }
}) {
  const [title, setTitle] = useState(note.title)
  const [tags, setTags] = useState<string[]>(note.tags ?? [])
  const [noteDate, setNoteDate] = useState<Date>(
    note.note_date ? parseISO(note.note_date) : new Date(note.created_at)
  )
  const [datepickerOpen, setDatepickerOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const mountedRef = useRef(false)
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => { mountedRef.current = true }, [])

  useEffect(() => {
    if (!mountedRef.current) return
    setDirty(true)
  }, [title, tags, noteDate])

  const handleSave = useCallback(async () => {
    setSaving(true)
    setSaveError(null)
    const fd = new FormData()
    fd.append('id', note.id)
    fd.append('title', title)
    fd.append('content', '')
    fd.append('tags', JSON.stringify(tags))
    fd.append('note_date', format(noteDate, 'yyyy-MM-dd'))
    const result = await updateNote(fd)
    setSaving(false)
    if (result && 'error' in result) setSaveError(result.error ?? 'Unknown error')
    else { setDirty(false); setSavedAt(new Date()) }
  }, [note.id, title, tags, noteDate])

  // Autosave 2s after the last change
  useEffect(() => {
    if (!dirty || saving) return
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = setTimeout(handleSave, 2000)
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    }
  }, [dirty, saving, handleSave])

  async function handleDelete() {
    if (!confirm(`Delete "${note.title}"? This cannot be undone.`)) return
    await deleteNote(note.id)
  }

  const isImage = note.file_type?.startsWith('image/')

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-6 py-3">
        <Link
          href="/notes"
          className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1 bg-transparent text-base font-semibold text-foreground outline-none placeholder:text-muted-foreground"
        />
        <div className="shrink-0 flex items-center gap-1.5 text-xs text-muted-foreground">
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {!saving && saveError && <span className="text-destructive">{saveError}</span>}
          {!saving && !saveError && savedAt && !dirty && (
            <span className="flex items-center gap-1 text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </span>
          )}
          {!saving && dirty && !saveError && <span className="text-muted-foreground">Saving in 2s…</span>}
        </div>
        <Button
          size="sm"
          onClick={() => { if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current); handleSave() }}
          disabled={saving || !dirty}
        >
          <Save className="mr-1.5 h-3.5 w-3.5" /> Save
        </Button>
        {note.file_url && (
          <a
            href={note.file_url}
            download={note.file_name ?? true}
            className="shrink-0 rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Download file"
          >
            <Download className="h-4 w-4" />
          </a>
        )}
        <button
          onClick={handleDelete}
          className="shrink-0 rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          title="Delete note"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Tag bar */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-6 py-2">
        <span className="text-xs font-medium text-muted-foreground">Tags</span>
        <div className="flex-1">
          <TagInput tags={tags} onChange={setTags} />
        </div>
        <div className="shrink-0 flex items-center gap-1.5 border-l border-border pl-3">
          <span className="text-xs font-medium text-muted-foreground">Date</span>
          <Popover open={datepickerOpen} onOpenChange={setDatepickerOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-foreground hover:bg-accent transition-colors"
              >
                <CalendarIcon className="h-3 w-3 text-muted-foreground" />
                {format(noteDate, 'MMM d, yyyy')}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar
                mode="single"
                selected={noteDate}
                onSelect={(d) => { if (d) { setNoteDate(d); setDatepickerOpen(false) } }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* File viewer */}
      <div className="min-h-0 flex-1 overflow-auto bg-muted/30 p-6">
        {isImage ? (
          <img
            src={note.file_url!}
            alt={note.title}
            className="mx-auto max-h-full max-w-full rounded-lg shadow-md object-contain"
          />
        ) : (
          <iframe
            src={note.file_url!}
            className="h-full w-full rounded-lg border border-border bg-background shadow-sm"
            title={note.title}
          />
        )}
      </div>
    </div>
  )
}
