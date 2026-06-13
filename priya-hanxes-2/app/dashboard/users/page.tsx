'use client'
import { useEffect, useState } from 'react'
import { ShieldCheck, Search, UserX } from 'lucide-react'

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'SALES', 'USER']

export default function UsersAdminPage() {
  const [users, setUsers] = useState<any[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const r = await fetch(`/api/users?search=${encodeURIComponent(q)}`, { credentials: 'same-origin' })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Failed (admins only)'); setUsers([]); return }
      setUsers(d.data?.items || [])
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const setRole = async (id: string, role: string) => {
    await fetch(`/api/users/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ role }) })
    load()
  }
  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/users/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ isActive }) })
    load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2"><ShieldCheck size={22}/> User Management</h1>
        <p className="text-sm text-neutral-500">Admin only — manage roles and access.</p>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} className="hx-input pl-9" placeholder="Search users…" />
        </div>
        <button onClick={load} className="hx-btn-ghost">Search</button>
      </div>

      {error && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{error}</div>}

      <div className="hx-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b bg-neutral-50 text-left text-xs uppercase tracking-wider text-neutral-500">
            <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Last login</th><th className="px-4 py-3"></th></tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan={5} className="px-4 py-10 text-center text-neutral-400">Loading…</td></tr>
            : users.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-neutral-400">No users.</td></tr>
            : users.map((u) => (
              <tr key={u.id} className="hover:bg-neutral-50">
                <td className="px-4 py-3">
                  <div className="font-medium">{u.firstName} {u.lastName}</div>
                  <div className="text-xs text-neutral-500">{u.email}</div>
                </td>
                <td className="px-4 py-3">
                  <select value={u.role} onChange={(e) => setRole(u.id, e.target.value)} className="rounded-lg border px-2 py-1 text-xs">
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <span className={`hx-badge ${u.isActive ? 'border-green-200 bg-green-50 text-green-700' : 'border-neutral-200 text-neutral-400'}`}>{u.isActive ? 'Active' : 'Disabled'}</span>
                </td>
                <td className="px-4 py-3 text-xs text-neutral-500">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggleActive(u.id, !u.isActive)} className="hx-btn-ghost text-xs px-2.5 py-1.5">
                    <UserX size={13}/> {u.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
