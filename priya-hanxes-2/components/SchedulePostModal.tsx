'use client'
import { useEffect, useState } from 'react'
import { X, Sparkles, Clock } from 'lucide-react'
import { COMMON_TIMEZONES, browserTimezone, zonedTimeToUtc, tzAbbrev } from '@/lib/timezone'

interface Props { onClose: () => void; onScheduled?: () => void }

export default function SchedulePostModal({ onClose, onScheduled }: Props) {
  const [platform, setPlatform] = useState('linkedin')
  const [content, setContent] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [localWhen, setLocalWhen] = useState('')
  const [tz, setTz] = useState('UTC')
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('professional')
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const b = browserTimezone(); setTz(b)
    // prefer the user's saved timezone from settings if present
    fetch('/api/settings', { credentials: 'same-origin' }).then(r => r.json()).then((d) => {
      if (d?.data?.timezone) setTz(d.data.timezone)
    }).catch(() => {})
  }, [])

  const generateWithAI = async () => {
    if (!topic.trim()) { setError('Enter a topic for AI generation'); return }
    setGenerating(true); setError('')
    try {
      const res = await fetch('/api/ai/generate-content', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ type: platform === 'instagram' ? 'INSTAGRAM_CAPTION' : 'LINKEDIN_POST', topic, tone, save: false }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Generation failed')
      setContent(data.data?.content || '')
    } catch (e: any) { setError(e.message) } finally { setGenerating(false) }
  }

  const schedule = async () => {
    if (!content.trim() || !localWhen) { setError('Content and schedule time are required'); return }
    if (platform === 'instagram' && !imageUrl.trim()) { setError('Instagram posts require an image URL'); return }
    const utc = zonedTimeToUtc(localWhen, tz)
    if (utc.getTime() < Date.now() - 60000) { setError('Pick a future time'); return }
    setSaving(true); setError('')
    try {
      const res = await fetch('/api/scheduler', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ platform, content, imageUrl: imageUrl || undefined, scheduledFor: utc.toISOString(), timezone: tz, title: topic || content.slice(0, 60) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Scheduling failed')
      onScheduled?.(); onClose()
    } catch (e: any) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
      <div className="hx-card w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-bold">Schedule a Post</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"><X size={18}/></button>
        </div>
        <div className="space-y-4 p-6">
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          <div>
            <label className="mb-1.5 block text-sm font-medium">Platform</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="hx-input">
              <option value="linkedin">LinkedIn</option><option value="instagram">Instagram</option>
            </select>
          </div>

          <div className="rounded-xl border bg-neutral-50 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles size={15}/> Generate with AI</div>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic…" className="hx-input" />
            <div className="flex gap-2">
              <select value={tone} onChange={(e) => setTone(e.target.value)} className="hx-input"><option>professional</option><option>friendly</option><option>bold</option><option>inspirational</option></select>
              <button onClick={generateWithAI} disabled={generating} className="hx-btn-primary flex-1">{generating ? 'Generating…' : 'Generate'}</button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Post content</label>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={6} className="hx-input resize-none" placeholder="Write or generate your post…" />
          </div>

          {platform === 'instagram' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium">Image URL (required for Instagram)</label>
              <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="hx-input" placeholder="https://…/image.jpg" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Publish at</label>
              <input type="datetime-local" value={localWhen} onChange={(e) => setLocalWhen(e.target.value)} className="hx-input" />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-sm font-medium"><Clock size={13}/> Timezone</label>
              <select value={tz} onChange={(e) => setTz(e.target.value)} className="hx-input">
                {[...new Set([tz, ...COMMON_TIMEZONES])].map((z) => <option key={z} value={z}>{z} ({tzAbbrev(z)})</option>)}
              </select>
            </div>
          </div>

          <button onClick={schedule} disabled={saving} className="hx-btn-primary w-full disabled:opacity-50">{saving ? 'Scheduling…' : 'Schedule post'}</button>
          <p className="text-center text-xs text-neutral-400">Starts as Pending; publishes automatically after approval at the chosen time in {tzAbbrev(tz)}.</p>
        </div>
      </div>
    </div>
  )
}
