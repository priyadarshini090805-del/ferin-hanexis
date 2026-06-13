'use client'
import { useEffect, useMemo, useState } from 'react'
import SchedulePostModal from '@/components/SchedulePostModal'
import { ChevronLeft, ChevronRight, Plus, Check, X, CalendarDays, Zap } from 'lucide-react'
import { formatInTz, tzAbbrev } from '@/lib/timezone'

interface Item { id: string; title: string; platform: string; scheduledFor: string; status: string; timezone?: string }

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  SCHEDULED: 'bg-blue-50 text-blue-700 border-blue-200',
  PUBLISHED: 'bg-green-50 text-green-700 border-green-200',
  PUBLISHING: 'bg-neutral-100 text-neutral-600 border-neutral-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through',
}
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

export default function SchedulerPage() {
  const [cursor, setCursor] = useState(new Date())
  const [items, setItems] = useState<Item[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const r = await fetch(`/api/scheduler?month=${cursor.getMonth() + 1}&year=${cursor.getFullYear()}`, { credentials: 'same-origin' })
      const d = await r.json()
      setItems(d.data?.scheduled || []); setStats(d.data?.stats)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [cursor])

  const act = async (id: string, action: 'approve' | 'reject' | 'publish_now') => {
    setBusy(id)
    try {
      await fetch(`/api/scheduler/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ action }) })
      await load()
    } finally { setBusy(null) }
  }

  const grid = useMemo(() => {
    const y = cursor.getFullYear(), m = cursor.getMonth()
    const first = new Date(y, m, 1).getDay()
    const days = new Date(y, m + 1, 0).getDate()
    const byDay: Record<number, Item[]> = {}
    items.forEach((it) => { const d = new Date(it.scheduledFor); if (d.getFullYear()===y && d.getMonth()===m) (byDay[d.getDate()] ||= []).push(it) })
    const cells: ({ day: number; items: Item[] } | null)[] = []
    for (let i = 0; i < first; i++) cells.push(null)
    for (let d = 1; d <= days; d++) cells.push({ day: d, items: byDay[d] || [] })
    return cells
  }, [cursor, items])

  const today = new Date()
  const isToday = (d: number) => today.getFullYear()===cursor.getFullYear() && today.getMonth()===cursor.getMonth() && today.getDate()===d

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content Calendar</h1>
          <p className="text-sm text-neutral-500">Schedule, approve and auto-publish posts.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="hx-btn-primary"><Plus size={16}/> Schedule post</button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 stagger">
          {[['Pending', stats.pending], ['Published', stats.published], ['Cancelled', stats.cancelled], ['Total', stats.total]].map(([l, v]) => (
            <div key={l as string} className="hx-card p-4"><div className="text-2xl font-bold">{v as number}</div><div className="text-xs uppercase tracking-wider text-neutral-500">{l}</div></div>
          ))}
        </div>
      )}

      <div className="hx-card overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="flex items-center gap-2">
            <CalendarDays size={18}/>
            <span className="font-semibold">{MONTHS[cursor.getMonth()]} {cursor.getFullYear()}</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth()-1))} className="rounded-lg p-2 hover:bg-neutral-100"><ChevronLeft size={18}/></button>
            <button onClick={() => setCursor(new Date())} className="rounded-lg px-3 py-1.5 text-sm hover:bg-neutral-100">Today</button>
            <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth()+1))} className="rounded-lg p-2 hover:bg-neutral-100"><ChevronRight size={18}/></button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-b bg-neutral-50 text-center text-[11px] font-medium uppercase tracking-wider text-neutral-500">
          {DOW.map((d) => <div key={d} className="py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((cell, i) => (
            <div key={i} className={`min-h-[110px] border-b border-r p-1.5 ${!cell ? 'bg-neutral-50/50' : ''}`}>
              {cell && (
                <>
                  <div className={`mb-1 text-xs font-medium ${isToday(cell.day) ? 'grid h-6 w-6 place-items-center rounded-full bg-black text-white' : 'text-neutral-500'}`}>{cell.day}</div>
                  <div className="space-y-1">
                    {cell.items.map((it) => (
                      <div key={it.id} className={`rounded-md border px-1.5 py-1 text-[11px] ${STATUS_STYLE[it.status] || 'border-neutral-200'}`}>
                        <div className="truncate font-medium">{it.title || it.platform}</div>
                        <div className="flex items-center justify-between">
                          <span className="opacity-70">{formatInTz(it.scheduledFor, it.timezone || 'UTC', false)} {tzAbbrev(it.timezone || 'UTC')} · {it.platform}</span>
                          {it.status === 'PENDING' && (
                            <span className="flex gap-0.5">
                              <button title="Approve" disabled={busy===it.id} onClick={() => act(it.id, 'approve')} className="rounded p-0.5 hover:bg-white/60"><Check size={12}/></button>
                              <button title="Reject" disabled={busy===it.id} onClick={() => act(it.id, 'reject')} className="rounded p-0.5 hover:bg-white/60"><X size={12}/></button>
                            </span>
                          )}
                          {(it.status === 'SCHEDULED' || it.status === 'PENDING') && (
                            <button title="Publish now" disabled={busy===it.id} onClick={() => act(it.id, 'publish_now')} className="rounded p-0.5 hover:bg-white/60"><Zap size={12}/></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      {loading && <p className="text-sm text-neutral-400">Loading…</p>}
      {showModal && <SchedulePostModal onClose={() => { setShowModal(false); load() }} />}
    </div>
  )
}
