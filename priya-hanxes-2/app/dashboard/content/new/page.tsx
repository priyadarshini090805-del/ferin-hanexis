'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Sparkles, Save, ArrowLeft, Image as ImageIcon, Copy, Check } from 'lucide-react'

const TYPES = [
  { value: 'LINKEDIN_POST', label: 'LinkedIn Post', icon: '💼' },
  { value: 'INSTAGRAM_CAPTION', label: 'Instagram Caption', icon: '📸' },
  { value: 'VIDEO_SCRIPT', label: 'Video Script', icon: '🎬' },
  { value: 'JOB_POST', label: 'Job Post', icon: '🏢' },
  { value: 'COMPANY_ANNOUNCEMENT', label: 'Announcement', icon: '📣' },
  { value: 'POSTER', label: 'Poster', icon: '🎨' },
]
const TONES = ['professional', 'friendly', 'bold', 'inspirational', 'casual']

export default function NewContentPage() {
  const router = useRouter()
  const [type, setType] = useState('LINKEDIN_POST')
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('professional')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const generate = async () => {
    if (type === 'POSTER') { router.push('/dashboard/content/poster'); return }
    if (!topic.trim()) { setError('Enter a topic or details'); return }
    setLoading(true); setError('')
    try {
      const r = await fetch('/api/ai/generate-content', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ type, topic, tone, save: false }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Generation failed'); return }
      setBody(d.data?.content || '')
      if (!title) setTitle(topic.slice(0, 80))
    } finally { setLoading(false) }
  }

  const save = async () => {
    if (!title || !body) { setError('Add a title and content'); return }
    setSaving(true); setError('')
    try {
      const r = await fetch('/api/content', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ title, body, type }),
      })
      if (!r.ok) { const d = await r.json(); setError(d.error || 'Save failed'); return }
      router.push('/dashboard/content')
    } finally { setSaving(false) }
  }

  const copy = () => { navigator.clipboard.writeText(body); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/dashboard/content" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-black"><ArrowLeft size={15}/> Content</Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create Content</h1>
        <p className="text-sm text-neutral-500">Generate posts, captions, video scripts, job posts and posters with AI.</p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">Type</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TYPES.map((t) => (
            <button key={t.value} onClick={() => setType(t.value)}
              className={`hx-card flex items-center gap-2 p-3 text-sm transition ${type === t.value ? 'ring-2 ring-black' : 'hover:bg-neutral-50'}`}>
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
      </div>

      {type === 'POSTER' ? (
        <div className="hx-card p-6 text-center">
          <ImageIcon className="mx-auto mb-2 text-neutral-400" />
          <p className="text-sm text-neutral-600">Posters are designed in the Poster Studio.</p>
          <button onClick={() => router.push('/dashboard/content/poster')} className="hx-btn-primary mt-3">Open Poster Studio</button>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium">Topic / details</label>
              <input value={topic} onChange={(e) => setTopic(e.target.value)} className="hx-input" placeholder={type === 'JOB_POST' ? 'e.g. Senior Engineer at Acme, remote' : 'What should it be about?'} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Tone</label>
              <select value={tone} onChange={(e) => setTone(e.target.value)} className="hx-input">{TONES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={generate} disabled={loading} className="hx-btn-primary disabled:opacity-50"><Sparkles size={16}/> {loading ? 'Generating…' : 'Generate with AI'}</button>

          <div className="hx-card p-5 space-y-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="hx-input font-medium" placeholder="Title" />
            <div className="relative">
              <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} className="hx-input resize-y" placeholder="Generated content appears here — edit freely before saving." />
              {body && <button onClick={copy} className="absolute right-2 top-2 rounded-lg border bg-white px-2 py-1 text-xs hover:bg-neutral-50">{copied ? <Check size={13}/> : <Copy size={13}/>}</button>}
            </div>
            <div className="flex justify-between text-xs text-neutral-400">
              <span>{body.length} characters</span>
            </div>
            <button onClick={save} disabled={saving} className="hx-btn-primary disabled:opacity-50"><Save size={16}/> {saving ? 'Saving…' : 'Save to library'}</button>
          </div>
        </>
      )}
    </div>
  )
}
