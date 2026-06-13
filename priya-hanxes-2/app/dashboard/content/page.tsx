'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Pencil, Trash2, FileText, Clock, History } from 'lucide-react'

const TYPE_LABEL: Record<string, string> = {
  LINKEDIN_POST: 'LinkedIn Post', INSTAGRAM_CAPTION: 'Instagram Caption', POSTER: 'Poster',
  VIDEO_SCRIPT: 'Video Script', JOB_POST: 'Job Post', COMPANY_ANNOUNCEMENT: 'Announcement',
}
const FILTERS = ['ALL', 'LINKEDIN_POST', 'INSTAGRAM_CAPTION', 'VIDEO_SCRIPT', 'JOB_POST', 'POSTER']

export default function ContentDashboard() {
  const [items, setItems] = useState<any[]>([])
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const r = await fetch('/api/content', { credentials: 'same-origin' })
    const d = await r.json()
    setItems(d.data || []); setLoading(false)
  }
  useEffect(() => { load() }, [])

  const del = async (id: string) => {
    if (!confirm('Delete this content?')) return
    await fetch(`/api/content/${id}`, { method: 'DELETE', credentials: 'same-origin' }); load()
  }

  const shown = filter === 'ALL' ? items : items.filter((c) => c.type === filter)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content</h1>
          <p className="text-sm text-neutral-500">{items.length} pieces · posts, captions, scripts, job posts, posters.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/content/poster" className="hx-btn-ghost">🎨 Poster Studio</Link>
          <Link href="/dashboard/content/new" className="hx-btn-primary"><Plus size={16}/> Create</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border bg-white p-1 w-fit">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${filter === f ? 'bg-black text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
            {f === 'ALL' ? 'All' : TYPE_LABEL[f] || f}
          </button>
        ))}
      </div>

      {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2].map(i => <div key={i} className="hx-skeleton h-40 rounded-2xl" />)}</div>
      : shown.length === 0 ? <div className="hx-card p-12 text-center text-neutral-500"><FileText className="mx-auto mb-2 opacity-40"/>No content yet. <Link href="/dashboard/content/new" className="text-black underline">Create your first piece</Link>.</div>
      : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
          {shown.map((c) => (
            <div key={c.id} className="hx-card hx-card-hover flex flex-col p-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="hx-badge border-neutral-200 text-neutral-600">{TYPE_LABEL[c.type] || c.type}</span>
                {c.aiGenerated && <span className="text-xs text-neutral-400">AI</span>}
              </div>
              <h3 className="font-semibold line-clamp-1">{c.title}</h3>
              <p className="mt-1 flex-1 text-sm text-neutral-600 line-clamp-3">{c.type === 'POSTER' ? '🎨 Poster (SVG)' : c.body}</p>
              <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs text-neutral-400">
                <span className="flex items-center gap-3">
                  <span className="flex items-center gap-1"><History size={12}/>{c.versions?.length || 1}</span>
                  <span className="flex items-center gap-1"><Clock size={12}/>{new Date(c.createdAt).toLocaleDateString()}</span>
                </span>
                <span className="flex gap-1">
                  <Link href={`/dashboard/content/editor?id=${c.id}`} className="rounded-lg p-1.5 hover:bg-neutral-100"><Pencil size={14}/></Link>
                  <button onClick={() => del(c.id)} className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"><Trash2 size={14}/></button>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
