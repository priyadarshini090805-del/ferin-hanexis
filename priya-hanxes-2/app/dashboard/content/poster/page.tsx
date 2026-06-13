'use client'
import { useState } from 'react'
import { Image as ImageIcon, Download, Sparkles } from 'lucide-react'

export default function PosterStudio() {
  const [topic, setTopic] = useState('')
  const [brand, setBrand] = useState('Hanexis')
  const [svg, setSvg] = useState<string | null>(null)
  const [meta, setMeta] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const generate = async () => {
    if (!topic.trim()) return
    setLoading(true); setError(''); setSvg(null)
    try {
      const r = await fetch('/api/content/poster', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin', body: JSON.stringify({ topic, brand }),
      })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Failed'); return }
      setSvg(d.data.svg); setMeta(d.data)
    } catch { setError('Something went wrong') } finally { setLoading(false) }
  }

  const download = () => {
    if (!svg) return
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = `poster-${Date.now()}.svg`; a.click(); URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2"><ImageIcon size={22}/> Poster Studio</h1>
        <p className="text-sm text-neutral-500">AI-generated monochrome posters for your social posts.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="hx-card p-6 space-y-4 h-fit">
          <div>
            <label className="block text-sm font-medium mb-1.5">Topic</label>
            <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={3} className="hx-input resize-none" placeholder="e.g. We're hiring senior engineers — remote, equity, impact" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Brand</label>
            <input value={brand} onChange={(e) => setBrand(e.target.value)} className="hx-input" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={generate} disabled={loading} className="hx-btn-primary w-full disabled:opacity-50">
            <Sparkles size={16}/> {loading ? 'Generating…' : 'Generate poster'}
          </button>
          {meta && (
            <div className="rounded-xl border bg-neutral-50 p-3 text-xs text-neutral-600 space-y-1">
              <div><b>Headline:</b> {meta.headline}</div>
              <div><b>Sub:</b> {meta.subheadline}</div>
              <div><b>CTA:</b> {meta.cta}</div>
            </div>
          )}
        </div>
        <div className="hx-card p-4">
          {svg ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border" dangerouslySetInnerHTML={{ __html: svg.replace('width="1080" height="1350"', 'width="100%" height="auto"') }} />
              <button onClick={download} className="hx-btn-ghost w-full"><Download size={16}/> Download SVG</button>
            </div>
          ) : (
            <div className="grid h-full min-h-[360px] place-items-center text-center text-neutral-400">
              <div><ImageIcon size={40} className="mx-auto mb-2 opacity-40"/>Your poster preview appears here</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
