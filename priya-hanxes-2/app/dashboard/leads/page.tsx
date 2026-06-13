'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, Plus, Upload, Download, ChevronLeft, ChevronRight, Tag as TagIcon } from 'lucide-react'

const STATUSES = ['ALL', 'NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST'] as const
const BADGE: Record<string, string> = {
  NEW: 'border-neutral-200 bg-neutral-100 text-neutral-700',
  CONTACTED: 'border-blue-200 bg-blue-50 text-blue-700',
  QUALIFIED: 'border-amber-200 bg-amber-50 text-amber-700',
  CONVERTED: 'border-green-200 bg-green-50 text-green-700',
  LOST: 'border-red-200 bg-red-50 text-red-600',
}

export default function LeadsPage() {
  const router = useRouter()
  const [leads, setLeads] = useState<any[]>([])
  const [filter, setFilter] = useState<typeof STATUSES[number]>('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const url = new URL('/api/leads', window.location.origin)
      if (filter !== 'ALL') url.searchParams.set('status', filter)
      if (search.trim()) url.searchParams.set('search', search.trim())
      url.searchParams.set('page', String(page))
      const r = await fetch(url.toString(), { credentials: 'same-origin' })
      const d = await r.json()
      const data = d.data
      setLeads(Array.isArray(data) ? data : data?.items || [])
      setMeta({ total: data?.total ?? (Array.isArray(data) ? data.length : 0), totalPages: data?.totalPages ?? 1 })
    } finally { setLoading(false) }
  }, [filter, search, page])

  useEffect(() => { fetchLeads() }, [filter, page])
  const onSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchLeads() }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
          <p className="text-sm text-neutral-500">{meta.total} total · add, import, tag and track.</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/leads/export" className="hx-btn-ghost"><Download size={16}/> Export</a>
          <Link href="/dashboard/leads/import" className="hx-btn-ghost"><Upload size={16}/> Import</Link>
          <Link href="/dashboard/leads/new" className="hx-btn-primary"><Plus size={16}/> New lead</Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={onSearch} className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="hx-input pl-9" placeholder="Search name, email, company…" />
        </form>
        <div className="flex gap-1 rounded-xl border bg-white p-1">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => { setFilter(s); setPage(1) }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${filter === s ? 'bg-black text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>{s}</button>
          ))}
        </div>
      </div>

      <div className="hx-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500">
            <tr><th className="px-4 py-3">Lead</th><th className="px-4 py-3">Company</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Tags</th><th className="px-4 py-3">Added</th></tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-400">Loading…</td></tr>
            : leads.length === 0 ? <tr><td colSpan={5} className="px-4 py-12 text-center text-neutral-400">No leads found. <Link href="/dashboard/leads/new" className="text-black underline">Add one</Link> or import a file.</td></tr>
            : leads.map((l) => (
              <tr key={l.id} onClick={() => router.push(`/dashboard/leads/${l.id}`)} className="cursor-pointer hover:bg-neutral-50">
                <td className="px-4 py-3"><div className="font-medium">{l.firstName} {l.lastName}</div><div className="text-xs text-neutral-500">{l.email}</div></td>
                <td className="px-4 py-3 text-neutral-700">{l.company || '—'}{l.jobTitle && <div className="text-xs text-neutral-400">{l.jobTitle}</div>}</td>
                <td className="px-4 py-3"><span className={`hx-badge ${BADGE[l.status] || 'border-neutral-200'}`}>{l.status}</span></td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(l.tags || []).slice(0, 3).map((t: any) => (
                      <span key={t.id || t} className="hx-badge border-neutral-200 text-neutral-600"><TagIcon size={10}/>{t.name || t}</span>
                    ))}
                    {(l.tags || []).length > 3 && <span className="text-xs text-neutral-400">+{l.tags.length - 3}</span>}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-neutral-500">{l.createdAt ? new Date(l.createdAt).toLocaleDateString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-neutral-500">Page {page} of {meta.totalPages}</span>
            <div className="flex gap-1">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border p-2 disabled:opacity-40 hover:bg-neutral-100"><ChevronLeft size={16}/></button>
              <button disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border p-2 disabled:opacity-40 hover:bg-neutral-100"><ChevronRight size={16}/></button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
