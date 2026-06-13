'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Mail, Phone, Building2, Linkedin, Tag as TagIcon, X, Sparkles, Trash2 } from 'lucide-react'

const STATUSES = ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST']
const BADGE: Record<string, string> = {
  NEW: 'border-neutral-200 bg-neutral-100 text-neutral-700',
  CONTACTED: 'border-blue-200 bg-blue-50 text-blue-700',
  QUALIFIED: 'border-amber-200 bg-amber-50 text-amber-700',
  CONVERTED: 'border-green-200 bg-green-50 text-green-700',
  LOST: 'border-red-200 bg-red-50 text-red-600',
}

export default function LeadDetailPage() {
  const id = useParams().id as string
  const [lead, setLead] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [newTag, setNewTag] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    const r = await fetch(`/api/leads/${id}`, { credentials: 'same-origin' })
    const d = await r.json(); setLead(d.data); setLoading(false)
  }
  useEffect(() => { if (id) load() }, [id])

  const setStatus = async (status: string) => {
    await fetch(`/api/leads/${id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ status }) })
    load()
  }
  const addTag = async () => {
    if (!newTag.trim()) return
    await fetch(`/api/leads/${id}/tags`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ tag: newTag.trim(), action: 'add' }) })
    setNewTag(''); load()
  }
  const removeTag = async (name: string) => {
    await fetch(`/api/leads/${id}/tags`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ tag: name, action: 'remove' }) })
    load()
  }
  const draftOutreach = async () => {
    setBusy(true); setMsg('')
    try {
      const r = await fetch('/api/outreach/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ leadId: id, generate: true }) })
      const d = await r.json()
      setMsg(r.ok ? 'AI message drafted — review it under Outreach.' : (d.error || 'Failed'))
    } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!confirm('Delete this lead?')) return
    await fetch(`/api/leads/${id}`, { method: 'DELETE', credentials: 'same-origin' })
    window.location.href = '/dashboard/leads'
  }

  if (loading) return <div className="hx-skeleton h-64 rounded-2xl" />
  if (!lead) return <div className="hx-card p-12 text-center text-neutral-500">Lead not found.</div>

  const tags: any[] = lead.tags || []
  const activities: any[] = lead.activities || []

  return (
    <div className="space-y-6">
      <Link href="/dashboard/leads" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-black"><ArrowLeft size={15}/> Back to leads</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{lead.firstName} {lead.lastName}</h1>
          {lead.jobTitle && <p className="text-sm text-neutral-500">{lead.jobTitle}{lead.company ? ` · ${lead.company}` : ''}</p>}
        </div>
        <div className="flex gap-2">
          <button onClick={draftOutreach} disabled={busy} className="hx-btn-primary"><Sparkles size={16}/> {busy ? 'Drafting…' : 'Draft outreach'}</button>
          <button onClick={remove} className="hx-btn-ghost text-red-600"><Trash2 size={15}/></button>
        </div>
      </div>
      {msg && <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700 animate-scale-in">{msg}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="hx-card p-6">
            <h3 className="mb-4 text-sm font-semibold">Contact</h3>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <Info icon={Mail} label="Email" value={lead.email} />
              <Info icon={Phone} label="Phone" value={lead.phone} />
              <Info icon={Building2} label="Company" value={lead.company} />
              <Info icon={Linkedin} label="LinkedIn" value={lead.linkedinUrl} />
            </div>
            {lead.notes && <p className="mt-4 rounded-xl bg-neutral-50 p-3 text-sm text-neutral-600">{lead.notes}</p>}
          </div>

          <div className="hx-card p-6">
            <h3 className="mb-4 text-sm font-semibold">Activity Timeline</h3>
            {activities.length === 0 ? <p className="text-sm text-neutral-400">No activity yet.</p> : (
              <ol className="relative space-y-4 border-l border-neutral-200 pl-5">
                {activities.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[23px] top-1 h-2.5 w-2.5 rounded-full bg-black" />
                    <div className="text-sm font-medium">{(a.activityType || a.type || 'EVENT').replace(/_/g, ' ').toLowerCase()}</div>
                    {a.description && <div className="text-sm text-neutral-600">{a.description}</div>}
                    <div className="text-xs text-neutral-400">{new Date(a.createdAt).toLocaleString()}</div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="hx-card p-6">
            <h3 className="mb-3 text-sm font-semibold">Status</h3>
            <span className={`hx-badge ${BADGE[lead.status] || 'border-neutral-200'} mb-3`}>{lead.status}</span>
            <div className="grid grid-cols-2 gap-2">
              {STATUSES.map((s) => (
                <button key={s} onClick={() => setStatus(s)} disabled={s === lead.status}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition ${s === lead.status ? 'border-black bg-black text-white' : 'hover:bg-neutral-100'}`}>{s}</button>
              ))}
            </div>
          </div>

          <div className="hx-card p-6">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><TagIcon size={15}/> Tags</h3>
            <div className="mb-3 flex gap-2">
              <input value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTag()} className="hx-input" placeholder="Add tag…" />
              <button onClick={addTag} className="hx-btn-primary px-3">Add</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.length === 0 && <span className="text-sm text-neutral-400">No tags.</span>}
              {tags.map((t) => (
                <span key={t.id || t} className="hx-badge border-neutral-200 text-neutral-700">
                  {t.name || t}
                  <button onClick={() => removeTag(t.name || t)} className="hover:text-black"><X size={12}/></button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Info({ icon: Icon, label, value }: { icon: any; label: string; value?: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon size={15} className="mt-0.5 text-neutral-400" />
      <div><div className="text-xs text-neutral-400">{label}</div><div className="break-words text-neutral-800">{value || '—'}</div></div>
    </div>
  )
}
