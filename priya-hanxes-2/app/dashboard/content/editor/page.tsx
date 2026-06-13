'use client'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Sparkles, Save, ArrowLeft, History, CalendarPlus, Copy, Check } from 'lucide-react'

const TYPES = ['LINKEDIN_POST', 'INSTAGRAM_CAPTION', 'VIDEO_SCRIPT', 'JOB_POST', 'COMPANY_ANNOUNCEMENT']
const label = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

export default function ContentEditor() {
  const router = useRouter()
  const id = useSearchParams().get('id') || ''
  const [type, setType] = useState('LINKEDIN_POST')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [versions, setVersions] = useState<any[]>([])
  const [topic, setTopic] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [sched, setSched] = useState({ open: false, platform: 'linkedin', when: '' })

  useEffect(() => {
    if (!id) return
    fetch(`/api/content/${id}`, { credentials: 'same-origin' }).then(r => r.json()).then((d) => {
      const c = d.data; if (!c) return
      setType(c.type); setTitle(c.title); setBody(c.body); setVersions(c.versions || [])
    })
  }, [id])

  const generate = async () => {
    if (!topic.trim()) { setError('Enter a topic to (re)generate'); return }
    setBusy('gen'); setError('')
    try {
      const r = await fetch('/api/ai/generate-content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ type, topic, save: false }) })
      const d = await r.json(); if (!r.ok) { setError(d.error || 'Failed'); return }
      setBody(d.data?.content || ''); if (!title) setTitle(topic.slice(0, 80))
    } finally { setBusy('') }
  }

  const save = async () => {
    if (!title || !body) { setError('Add a title and content'); return }
    setBusy('save'); setError('')
    try {
      if (id) {
        await fetch(`/api/content/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ title, body }) })
      } else {
        await fetch('/api/content', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ title, body, type }) })
      }
      router.push('/dashboard/content')
    } finally { setBusy('') }
  }

  const schedule = async () => {
    if (!sched.when) { setError('Pick a date/time'); return }
    setBusy('sched')
    try {
      const r = await fetch('/api/scheduler', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ title, content: body, platform: sched.platform, scheduledFor: new Date(sched.when).toISOString(), contentId: id || undefined }) })
      if (r.ok) { router.push('/dashboard/scheduler') } else { const d = await r.json(); setError(d.error || 'Schedule failed') }
    } finally { setBusy('') }
  }

  const copy = () => { navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  return (
    <div className="max-w-4xl space-y-6">
      <Link href="/dashboard/content" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-black"><ArrowLeft size={15}/> Content</Link>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{id ? 'Edit Content' : 'New Content'}</h1>
        <select value={type} onChange={(e) => setType(e.target.value)} disabled={!!id} className="hx-input w-48">{TYPES.map((t) => <option key={t} value={t}>{label(t)}</option>)}</select>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex gap-2">
            <input value={topic} onChange={(e) => setTopic(e.target.value)} className="hx-input" placeholder="Topic to (re)generate with AI…" />
            <button onClick={generate} disabled={busy==='gen'} className="hx-btn-ghost shrink-0"><Sparkles size={16}/> {busy==='gen'?'…':'Generate'}</button>
          </div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="hx-input font-medium" placeholder="Title" />
          <div className="relative">
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={16} className="hx-input resize-y" placeholder="Write or generate content…" />
            {body && <button onClick={copy} className="absolute right-2 top-2 rounded-lg border bg-white px-2 py-1 text-xs hover:bg-neutral-50">{copied ? <Check size={13}/> : <Copy size={13}/>}</button>}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button onClick={save} disabled={busy==='save'} className="hx-btn-primary disabled:opacity-50"><Save size={16}/> {busy==='save'?'Saving…':'Save'}</button>
            <button onClick={() => setSched((s) => ({ ...s, open: !s.open }))} className="hx-btn-ghost"><CalendarPlus size={16}/> Schedule</button>
            <span className="self-center text-xs text-neutral-400">{body.length} chars</span>
          </div>
          {sched.open && (
            <div className="hx-card p-4 flex flex-wrap items-end gap-3">
              <div><label className="block text-xs text-neutral-500 mb-1">Platform</label>
                <select value={sched.platform} onChange={(e) => setSched({ ...sched, platform: e.target.value })} className="hx-input"><option value="linkedin">LinkedIn</option><option value="instagram">Instagram</option></select></div>
              <div><label className="block text-xs text-neutral-500 mb-1">When</label>
                <input type="datetime-local" value={sched.when} onChange={(e) => setSched({ ...sched, when: e.target.value })} className="hx-input" /></div>
              <button onClick={schedule} disabled={busy==='sched'} className="hx-btn-primary">{busy==='sched'?'…':'Add to calendar'}</button>
              <p className="w-full text-xs text-neutral-400">Scheduled posts start as Pending and publish after approval in the Content Calendar.</p>
            </div>
          )}
        </div>

        <div className="hx-card p-5 h-fit">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><History size={15}/> Version history</h3>
          {versions.length === 0 ? <p className="text-sm text-neutral-400">{id ? 'One version.' : 'Versions appear after you save.'}</p> : (
            <div className="space-y-2">
              {versions.slice().sort((a,b)=>b.versionNumber-a.versionNumber).map((v) => (
                <button key={v.id} onClick={() => setBody(v.body)} className="block w-full rounded-xl border px-3 py-2 text-left text-sm hover:bg-neutral-50">
                  <div className="font-medium">v{v.versionNumber}</div>
                  <div className="text-xs text-neutral-500 line-clamp-1">{v.body}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
