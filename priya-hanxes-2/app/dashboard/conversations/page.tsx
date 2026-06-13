'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessagesSquare, Plus, Search, X } from 'lucide-react'

const PLATFORM_BADGE: Record<string, string> = {
  linkedin: 'border-blue-200 bg-blue-50 text-blue-700',
  instagram: 'border-pink-200 bg-pink-50 text-pink-700',
  manual: 'border-neutral-200 bg-neutral-100 text-neutral-600',
}

export default function ConversationsPage() {
  const router = useRouter()
  const [convos, setConvos] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [leads, setLeads] = useState<any[]>([])
  const [newLead, setNewLead] = useState('')
  const [newPlatform, setNewPlatform] = useState('linkedin')
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    const r = await fetch('/api/conversations', { credentials: 'same-origin' })
    const d = await r.json(); setConvos(d.data || []); setLoading(false)
  }
  useEffect(() => { load() }, [])

  const openNew = async () => {
    setShowNew(true)
    if (leads.length === 0) {
      const r = await fetch('/api/leads?pageSize=100', { credentials: 'same-origin' })
      const d = await r.json(); setLeads(d.data?.items || [])
    }
  }

  const create = async () => {
    if (!newLead) return
    setCreating(true)
    try {
      const r = await fetch('/api/conversations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ leadId: newLead, platform: newPlatform }),
      })
      const d = await r.json()
      if (r.ok && d.data?.id) router.push(`/dashboard/conversations/${d.data.id}`)
    } finally { setCreating(false) }
  }

  const shown = convos.filter((c) => {
    if (!q.trim()) return true
    const name = `${c.lead?.firstName || ''} ${c.lead?.lastName || ''} ${c.lead?.company || ''}`.toLowerCase()
    return name.includes(q.toLowerCase())
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conversations</h1>
          <p className="text-sm text-neutral-500">Track threads and get AI reply suggestions.</p>
        </div>
        <button onClick={openNew} className="hx-btn-primary"><Plus size={16}/> New conversation</button>
      </div>

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="hx-input pl-9" placeholder="Search by lead or company…" />
      </div>

      {loading ? <div className="space-y-2">{[0,1,2].map(i => <div key={i} className="hx-skeleton h-16 rounded-2xl" />)}</div>
      : shown.length === 0 ? <div className="hx-card p-12 text-center text-neutral-500"><MessagesSquare className="mx-auto mb-2 opacity-40"/>No conversations yet. Start one from a lead.</div>
      : (
        <div className="space-y-2 stagger">
          {shown.map((c) => {
            const last = c.messages?.[0]
            return (
              <button key={c.id} onClick={() => router.push(`/dashboard/conversations/${c.id}`)}
                className="hx-card hx-card-hover flex w-full items-center gap-4 p-4 text-left">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black text-white font-semibold">
                  {(c.lead?.firstName?.[0] || '?').toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{c.lead ? `${c.lead.firstName} ${c.lead.lastName}` : 'Lead'}</span>
                    <span className={`hx-badge ${PLATFORM_BADGE[c.platform] || PLATFORM_BADGE.manual}`}>{c.platform}</span>
                    {c.unreadCount > 0 && <span className="hx-badge border-black bg-black text-white">{c.unreadCount}</span>}
                  </div>
                  <p className="truncate text-sm text-neutral-500">{last ? `${last.sender === 'user' ? 'You: ' : ''}${last.content}` : 'No messages yet'}</p>
                </div>
                {c.lastMessageAt && <span className="shrink-0 text-xs text-neutral-400">{new Date(c.lastMessageAt).toLocaleDateString()}</span>}
              </button>
            )
          })}
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
          <div className="hx-card w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-bold">New Conversation</h2>
              <button onClick={() => setShowNew(false)} className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"><X size={18}/></button>
            </div>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Lead</label>
                <select value={newLead} onChange={(e) => setNewLead(e.target.value)} className="hx-input">
                  <option value="">Select a lead…</option>
                  {leads.map((l) => <option key={l.id} value={l.id}>{l.firstName} {l.lastName}{l.company ? ` · ${l.company}` : ''}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Platform</label>
                <select value={newPlatform} onChange={(e) => setNewPlatform(e.target.value)} className="hx-input">
                  <option value="linkedin">LinkedIn</option><option value="instagram">Instagram</option><option value="manual">Manual / Other</option>
                </select>
              </div>
              <button onClick={create} disabled={!newLead || creating} className="hx-btn-primary w-full disabled:opacity-50">{creating ? 'Starting…' : 'Start conversation'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
