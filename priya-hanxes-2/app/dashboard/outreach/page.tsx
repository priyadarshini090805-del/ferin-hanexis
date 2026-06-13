'use client'
import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Clock, Send, Sparkles } from 'lucide-react'

type Msg = {
  id: string; messageContent: string; approvalStatus: string; channel: string; messageType: string;
  createdAt: string; lead?: { id: string; firstName: string; lastName: string; company?: string }
}

const STATUS_TABS = ['PENDING_APPROVAL', 'SENT', 'REJECTED'] as const

export default function OutreachPage() {
  const [tab, setTab] = useState<typeof STATUS_TABS[number]>('PENDING_APPROVAL')
  const [items, setItems] = useState<Msg[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)

  const load = async (status: string) => {
    setLoading(true)
    try {
      const r = await fetch(`/api/outreach/history?status=${status}`, { credentials: 'same-origin' })
      const d = await r.json()
      setItems(d.data?.items || [])
    } finally { setLoading(false) }
  }
  useEffect(() => { load(tab) }, [tab])

  const act = async (id: string, action: 'approve' | 'reject') => {
    setBusy(id)
    try {
      await fetch(`/api/outreach/${id}/approve`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin', body: JSON.stringify({ action }),
      })
      setItems((prev) => prev.filter((m) => m.id !== id))
    } finally { setBusy(null) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Outreach</h1>
          <p className="text-sm text-neutral-500">Review, approve and dispatch AI-drafted messages.</p>
        </div>
        <span className="hx-badge border-neutral-200 text-neutral-600"><Sparkles size={13}/> Approval queue</span>
      </div>

      <div className="flex gap-1 rounded-xl border bg-white p-1 w-fit">
        {STATUS_TABS.map((s) => (
          <button key={s} onClick={() => setTab(s)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${tab === s ? 'bg-black text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
            {s === 'PENDING_APPROVAL' ? 'Pending' : s === 'SENT' ? 'Sent' : 'Rejected'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="hx-skeleton h-24 rounded-2xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="hx-card p-12 text-center text-neutral-500">
          <Clock className="mx-auto mb-3 opacity-40" /> No {tab === 'PENDING_APPROVAL' ? 'pending' : tab.toLowerCase()} messages.
        </div>
      ) : (
        <div className="space-y-3 stagger">
          {items.map((m) => (
            <div key={m.id} className="hx-card hx-card-hover p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold">{m.lead ? `${m.lead.firstName} ${m.lead.lastName}` : 'Lead'}</span>
                    {m.lead?.company && <span className="text-neutral-400">· {m.lead.company}</span>}
                    <span className="hx-badge border-neutral-200 text-neutral-500">{m.channel}</span>
                    <span className="hx-badge border-neutral-200 text-neutral-500">{m.messageType.replace(/_/g,' ').toLowerCase()}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-700">{m.messageContent}</p>
                </div>
                {tab === 'PENDING_APPROVAL' && (
                  <div className="flex shrink-0 gap-2">
                    <button disabled={busy===m.id} onClick={() => act(m.id, 'approve')} className="hx-btn-primary text-xs px-3 py-2">
                      <CheckCircle2 size={15}/> Approve
                    </button>
                    <button disabled={busy===m.id} onClick={() => act(m.id, 'reject')} className="hx-btn-ghost text-xs px-3 py-2">
                      <XCircle size={15}/> Reject
                    </button>
                  </div>
                )}
                {tab === 'SENT' && <span className="hx-badge border-green-200 bg-green-50 text-green-700 shrink-0"><Send size={12}/> Sent</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
