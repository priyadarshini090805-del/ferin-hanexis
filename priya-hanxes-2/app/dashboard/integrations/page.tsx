'use client'
import { useEffect, useState } from 'react'
import { Linkedin, Instagram, Mail, Check, Plug, RefreshCw, AlertTriangle } from 'lucide-react'

const PROVIDERS = [
  { key: 'LINKEDIN', path: 'linkedin', label: 'LinkedIn', icon: Linkedin, desc: 'Publish posts & capture engagement.' },
  { key: 'INSTAGRAM', path: 'instagram', label: 'Instagram', icon: Instagram, desc: 'Publish image posts to a Business account.' },
  { key: 'GOOGLE', path: 'google', label: 'Gmail', icon: Mail, desc: 'Auto-capture inbound inquiry emails as leads.' },
]

export default function IntegrationsPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState('')

  const load = async () => {
    setLoading(true)
    const r = await fetch('/api/integrations', { credentials: 'same-origin' })
    const d = await r.json(); setItems(d.data || []); setLoading(false)
  }
  useEffect(() => {
    load()
    const p = new URLSearchParams(window.location.search)
    if (p.get('connected')) setBanner(`${p.get('connected')} connected successfully.`)
    if (p.get('error')) setBanner(`Connection error: ${p.get('error')}`)
  }, [])

  const connect = (path: string) => { window.location.href = `/api/integrations/${path}/authorize` }
  const disconnect = async (id: string) => {
    if (!confirm('Disconnect this integration? Stored tokens will be revoked.')) return
    await fetch(`/api/integrations/${id}`, { method: 'DELETE', credentials: 'same-origin' }); load()
  }

  const byProvider = (key: string) => items.find((i) => i.provider === key)
  const health = (it: any) => {
    if (!it || it.status !== 'ACTIVE') return { label: it?.status || 'Not connected', cls: 'border-neutral-200 text-neutral-500' }
    const exp = it.tokens?.[0]?.expiresAt
    if (exp && new Date(exp).getTime() < Date.now()) return { label: 'Token expired', cls: 'border-amber-200 bg-amber-50 text-amber-700' }
    return { label: 'Active', cls: 'border-green-200 bg-green-50 text-green-700' }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
        <p className="text-sm text-neutral-500">Connect your accounts. Tokens are encrypted and auto-refreshed.</p>
      </div>
      {banner && <div className="rounded-xl border bg-neutral-50 px-4 py-3 text-sm">{banner}</div>}

      {loading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2].map(i => <div key={i} className="hx-skeleton h-44 rounded-2xl"/>)}</div> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
          {PROVIDERS.map((p) => {
            const it = byProvider(p.key)
            const connected = it && it.status === 'ACTIVE'
            const h = health(it)
            return (
              <div key={p.key} className="hx-card flex flex-col p-5">
                <div className="flex items-start justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-neutral-100"><p.icon size={20}/></div>
                  <span className={`hx-badge ${h.cls}`}>{connected && h.label === 'Active' && <Check size={11}/>}{h.label === 'Token expired' && <AlertTriangle size={11}/>}{h.label}</span>
                </div>
                <h3 className="mt-3 font-semibold">{p.label}</h3>
                <p className="mt-1 flex-1 text-sm text-neutral-500">{p.desc}</p>
                {connected && (
                  <div className="mt-3 space-y-0.5 text-xs text-neutral-400">
                    {it.profileName && <div>Account: <span className="text-neutral-600">{it.profileName}</span></div>}
                    {it.connectedAt && <div>Connected {new Date(it.connectedAt).toLocaleDateString()}</div>}
                    {it.lastSyncAt && <div>Last sync {new Date(it.lastSyncAt).toLocaleDateString()}</div>}
                  </div>
                )}
                <div className="mt-4">
                  {connected
                    ? <button onClick={() => disconnect(it.id)} className="hx-btn-ghost w-full text-red-600"><Plug size={15}/> Disconnect</button>
                    : <button onClick={() => connect(p.path)} className="hx-btn-primary w-full">{h.label === 'Token expired' ? <><RefreshCw size={15}/> Reconnect</> : <><Plug size={15}/> Connect</>}</button>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="hx-card p-5 text-sm text-neutral-500">
        <div className="mb-1 font-medium text-neutral-700">How it works</div>
        OAuth 2.0 with encrypted token storage (AES-256) and automatic refresh. LinkedIn posts publish via the UGC API; Instagram via the Graph API (Business accounts, image required). Inbound webhooks create leads automatically. LinkedIn DM/connection sync isn't offered by LinkedIn's public API.
      </div>
    </div>
  )
}
