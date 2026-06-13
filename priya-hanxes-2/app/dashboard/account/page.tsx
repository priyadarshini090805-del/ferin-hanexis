'use client'
import { useEffect, useState } from 'react'
import { KeyRound, MonitorSmartphone, LogOut } from 'lucide-react'

export default function AccountPage() {
  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const [sessions, setSessions] = useState<any>(null)

  const loadSessions = async () => {
    const r = await fetch('/api/auth/sessions', { credentials: 'same-origin' })
    const d = await r.json(); setSessions(d.data || null)
  }
  useEffect(() => { loadSessions() }, [])

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(''); setErr('')
    if (next.length < 8) { setErr('New password must be at least 8 characters'); return }
    if (next !== confirm) { setErr('Passwords do not match'); return }
    setBusy(true)
    try {
      const r = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ currentPassword: cur, newPassword: next }) })
      const d = await r.json()
      if (!r.ok) { setErr(d.error || 'Failed'); return }
      setMsg('Password updated.'); setCur(''); setNext(''); setConfirm('')
    } finally { setBusy(false) }
  }

  const revokeAll = async () => {
    await fetch('/api/auth/sessions', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ logoutAllDevices: true }) })
    loadSessions()
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Account &amp; Security</h1>
        <p className="text-sm text-neutral-500">Manage your password and active sessions.</p>
      </div>

      <div className="hx-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold"><KeyRound size={16}/> Change password</h3>
        {err && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        {msg && <div className="mb-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">{msg}</div>}
        <form onSubmit={changePassword} className="space-y-3">
          <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} className="hx-input" placeholder="Current password (leave blank if set via Google/LinkedIn)" />
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} className="hx-input" placeholder="New password" />
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="hx-input" placeholder="Confirm new password" />
          <button disabled={busy} className="hx-btn-primary disabled:opacity-50">{busy ? 'Saving…' : 'Update password'}</button>
        </form>
      </div>

      <div className="hx-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><MonitorSmartphone size={16}/> Active sessions {sessions ? `(${sessions.activeSessionCount})` : ''}</h3>
          <button onClick={revokeAll} className="hx-btn-ghost text-xs"><LogOut size={13}/> Sign out all devices</button>
        </div>
        <div className="space-y-2">
          {(sessions?.sessions || []).length === 0 && <p className="text-sm text-neutral-400">No tracked sessions.</p>}
          {(sessions?.sessions || []).map((s: any) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm">
              <div>
                <div className="font-medium">{s.userAgent ? s.userAgent.slice(0, 48) : 'Session'}</div>
                <div className="text-xs text-neutral-500">{s.ipAddress || 'unknown IP'} · expires {new Date(s.expiresAt).toLocaleDateString()}</div>
              </div>
            </div>
          ))}
        </div>
        {sessions?.lastLogin && <p className="mt-3 text-xs text-neutral-400">Last login: {new Date(sessions.lastLogin).toLocaleString()} {sessions.lastLoginIp ? `· ${sessions.lastLoginIp}` : ''}</p>}
      </div>
    </div>
  )
}
