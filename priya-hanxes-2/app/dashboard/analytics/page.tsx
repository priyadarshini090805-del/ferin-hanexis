'use client'
import { useEffect, useState } from 'react'
import { BarList, Donut, LineChart } from '@/components/Charts'
import { TrendingUp, Users, Megaphone, MailCheck, Download, FileText } from 'lucide-react'

export default function AnalyticsPage() {
  const [kpi, setKpi] = useState<any>(null)
  const [funnel, setFunnel] = useState<any[]>([])
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        const [k, f, c] = await Promise.all([
          fetch('/api/analytics/kpi', { credentials: 'same-origin' }).then(r => r.json()),
          fetch('/api/analytics/funnel', { credentials: 'same-origin' }).then(r => r.json()),
          fetch('/api/analytics/campaigns', { credentials: 'same-origin' }).then(r => r.json()),
        ])
        setKpi(k.data || null); setFunnel(f.data || []); setCampaigns(c.data || [])
      } finally { setLoading(false) }
    })()
  }, [])

  if (loading) return <div className="space-y-4"><div className="hx-skeleton h-24 rounded-2xl" /><div className="grid gap-4 lg:grid-cols-2"><div className="hx-skeleton h-72 rounded-2xl" /><div className="hx-skeleton h-72 rounded-2xl" /></div></div>

  const cards = [
    { label: 'Total Leads', value: kpi?.totalLeads ?? 0, icon: Users },
    { label: 'Conversion Rate', value: `${kpi?.conversionRate ?? 0}%`, icon: TrendingUp },
    { label: 'Active Campaigns', value: kpi?.activeCampaigns ?? 0, icon: Megaphone },
    { label: 'Reply Rate', value: `${kpi?.replyRate ?? 0}%`, icon: MailCheck },
  ]
  const funnelData = (funnel || []).map((s: any) => ({ label: s.status, value: s.count }))
  const statusData = funnelData.filter((d: any) => d.value > 0)
  const campaignData = (campaigns || []).slice(0, 6).map((c: any) => ({ label: c.name, value: c.messagesSent || 0 }))
  // Build a simple timeline from campaign sent counts as a stand-in series when no daily series exists.
  const timeline = (campaigns || []).slice(0, 8).map((c: any, i: number) => ({ x: c.name?.slice(0, 6) || String(i), y: c.totalLeads || 0 }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-neutral-500">Live metrics from your leads, campaigns and outreach.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 stagger">
        {cards.map((c) => (
          <div key={c.label} className="hx-card hx-card-hover p-5">
            <c.icon size={18} className="text-neutral-400" />
            <div className="mt-3 text-3xl font-bold tabular-nums">{c.value}</div>
            <div className="text-xs uppercase tracking-wider text-neutral-500">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="hx-card p-6">
          <h3 className="mb-4 text-sm font-semibold">Conversion Funnel</h3>
          {funnelData.some((d:any)=>d.value>0) ? <BarList data={funnelData} /> : <Empty/>}
        </div>
        <div className="hx-card p-6">
          <h3 className="mb-4 text-sm font-semibold">Lead Status Breakdown</h3>
          {statusData.length ? <Donut data={statusData} /> : <Empty/>}
        </div>
      </div>

      <div className="hx-card p-6">
        <h3 className="mb-4 text-sm font-semibold">Leads by Campaign</h3>
        {timeline.length ? <LineChart points={timeline} /> : <Empty/>}
      </div>

      <div className="hx-card p-6">
        <h3 className="mb-4 text-sm font-semibold">Campaign Performance (messages sent)</h3>
        {campaignData.length ? <BarList data={campaignData} /> : <Empty/>}
      </div>

      <ReportPanel />
    </div>
  )
}

function ReportPanel() {
  const today = new Date().toISOString().slice(0, 10)
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  const [from, setFrom] = useState(monthAgo)
  const [to, setTo] = useState(today)
  const dl = (format: string) => {
    const url = `/api/analytics/export?format=${format}&dateFrom=${new Date(from).toISOString()}&dateTo=${new Date(to + 'T23:59:59').toISOString()}`
    window.open(url, '_blank')
  }
  return (
    <div className="hx-card p-6">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold"><FileText size={15}/> Reports</h3>
      <p className="mb-4 text-xs text-neutral-500">Generate and download a report for a date range.</p>
      <div className="flex flex-wrap items-end gap-3">
        <div><label className="mb-1 block text-xs text-neutral-500">From</label><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="hx-input" /></div>
        <div><label className="mb-1 block text-xs text-neutral-500">To</label><input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="hx-input" /></div>
        <button onClick={() => dl('csv')} className="hx-btn-ghost"><Download size={15}/> CSV</button>
        <button onClick={() => dl('json')} className="hx-btn-primary"><Download size={15}/> JSON report</button>
      </div>
    </div>
  )
}

function Empty() { return <p className="py-8 text-center text-sm text-neutral-400">No data yet — create leads and launch a campaign to see insights.</p> }
