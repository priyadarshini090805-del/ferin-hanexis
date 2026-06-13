'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BarList, Donut } from '@/components/Charts'
import { Users, TrendingUp, Megaphone, Send, CalendarClock, ArrowRight, Sparkles, Activity as ActivityIcon } from 'lucide-react'

export default function DashboardHome() {
  const [kpi, setKpi] = useState<any>(null)
  const [funnel, setFunnel] = useState<any[]>([])
  const [overview, setOverview] = useState<any>(null)
  const [feed, setFeed] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        const [k, f, o, a] = await Promise.all([
          fetch('/api/analytics/kpi', { credentials: 'same-origin' }).then(r => r.json()),
          fetch('/api/analytics/funnel', { credentials: 'same-origin' }).then(r => r.json()),
          fetch('/api/dashboard', { credentials: 'same-origin' }).then(r => r.json()),
          fetch('/api/activities?limit=8', { credentials: 'same-origin' }).then(r => r.json()),
        ])
        setKpi(k.data || null); setFunnel(f.data || []); setOverview(o.data || null); setFeed(a.data || [])
      } finally { setLoading(false) }
    })()
  }, [])

  if (loading) return <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="hx-skeleton h-28 rounded-2xl"/>)}</div><div className="hx-skeleton h-72 rounded-2xl"/></div>

  const cards = [
    { label: 'Total Leads', value: kpi?.totalLeads ?? 0, sub: `${kpi?.newLeadsToday ?? 0} today`, icon: Users },
    { label: 'Conversions', value: kpi?.convertedLeads ?? 0, sub: `${kpi?.conversionRate ?? 0}% rate`, icon: TrendingUp },
    { label: 'Active Campaigns', value: kpi?.activeCampaigns ?? 0, sub: `${kpi?.completedCampaigns ?? 0} completed`, icon: Megaphone },
    { label: 'Messages Sent', value: kpi?.messagesSent ?? 0, sub: `${kpi?.replyRate ?? 0}% reply rate`, icon: Send },
  ]
  const funnelData = (funnel || []).map((s: any) => ({ label: s.status, value: s.count }))
  const statusData = funnelData.filter((d: any) => d.value > 0)
  const upcoming = overview?.upcomingScheduled || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
          <p className="text-sm text-neutral-500">Your lead-gen engine at a glance.</p>
        </div>
        <Link href="/dashboard/analytics" className="hx-btn-ghost">Full analytics <ArrowRight size={15}/></Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 stagger">
        {cards.map((c) => (
          <div key={c.label} className="hx-card hx-card-hover p-5">
            <c.icon size={18} className="text-neutral-400" />
            <div className="mt-3 text-3xl font-bold tabular-nums">{c.value}</div>
            <div className="text-xs uppercase tracking-wider text-neutral-500">{c.label}</div>
            <div className="mt-1 text-xs text-neutral-400">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="hx-card p-6">
          <h3 className="mb-4 text-sm font-semibold">Conversion Funnel</h3>
          {funnelData.some((d: any) => d.value > 0) ? <BarList data={funnelData} /> : <Empty/>}
        </div>
        <div className="hx-card p-6">
          <h3 className="mb-4 text-sm font-semibold">Lead Status</h3>
          {statusData.length ? <Donut data={statusData} /> : <Empty/>}
        </div>
      </div>

      <div className="hx-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold"><ActivityIcon size={15}/> Recent activity</h3>
        {feed.length === 0 ? <Empty text="Activity will appear here as you work."/> : (
          <ol className="relative space-y-3 border-l border-neutral-200 pl-5">
            {feed.map((a) => (
              <li key={a.id} className="relative">
                <span className="absolute -left-[23px] top-1.5 h-2.5 w-2.5 rounded-full bg-black" />
                <div className="text-sm font-medium">{a.title}</div>
                <div className="text-xs text-neutral-400">{a.type.replace(/_/g,' ').toLowerCase()} · {new Date(a.createdAt).toLocaleString()}</div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="hx-card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><CalendarClock size={15}/> Upcoming scheduled</h3>
            <Link href="/dashboard/scheduler" className="text-xs text-neutral-500 hover:text-black">Calendar →</Link>
          </div>
          {upcoming.length === 0 ? <Empty text="Nothing scheduled. Plan a post in the calendar."/> : (
            <div className="space-y-2">
              {upcoming.slice(0, 5).map((s: any) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm">
                  <span className="truncate font-medium">{s.title}</span>
                  <span className="shrink-0 text-xs text-neutral-500">{s.platform} · {s.scheduledFor ? new Date(s.scheduledFor).toLocaleDateString() : '—'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="hx-card p-6">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Sparkles size={15}/> Quick actions</h3>
          <div className="space-y-2 text-sm">
            <Link href="/dashboard/leads/new" className="block rounded-xl border px-4 py-2.5 hover:bg-neutral-50">+ Add a lead</Link>
            <Link href="/dashboard/ai" className="block rounded-xl border px-4 py-2.5 hover:bg-neutral-50">Generate an AI message</Link>
            <Link href="/dashboard/content/new" className="block rounded-xl border px-4 py-2.5 hover:bg-neutral-50">Create content</Link>
            <Link href="/dashboard/campaigns/new" className="block rounded-xl border px-4 py-2.5 hover:bg-neutral-50">Launch a campaign</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function Empty({ text = 'No data yet.' }: { text?: string }) { return <p className="py-8 text-center text-sm text-neutral-400">{text}</p> }
