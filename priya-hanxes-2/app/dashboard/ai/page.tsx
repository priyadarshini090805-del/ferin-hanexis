'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Sparkles, Copy, Check, Send, Save, BookMarked, Trash2, AlertTriangle } from 'lucide-react'

const MESSAGE_TYPES = ['CONNECTION_MESSAGE', 'FOLLOWUP_MESSAGE', 'SALES_PITCH', 'COLD_OUTREACH', 'CALL_INVITATION', 'REENGAGEMENT']
const TONES = ['PROFESSIONAL', 'FRIENDLY', 'CONSULTATIVE', 'DIRECT', 'EXECUTIVE']
const LENGTHS = ['SHORT', 'MEDIUM', 'LONG']
const label = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

export default function AIPage() {
  const preLead = useSearchParams().get('leadId') || ''
  const [leads, setLeads] = useState<any[]>([])
  const [templates, setTemplates] = useState<any[]>([])
  const [form, setForm] = useState({ leadId: preLead, messageType: 'CONNECTION_MESSAGE', tone: 'PROFESSIONAL', length: 'MEDIUM', productName: '', valueProposition: '', industry: '' })
  const [result, setResult] = useState<any>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [usage, setUsage] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [sent, setSent] = useState('')

  const loadAux = async () => {
    const [l, t, u] = await Promise.all([
      fetch('/api/leads?pageSize=100', { credentials: 'same-origin' }).then(r => r.json()),
      fetch('/api/ai/prompts', { credentials: 'same-origin' }).then(r => r.json()),
      fetch('/api/ai/generate-message', { credentials: 'same-origin' }).then(r => r.json()).catch(() => null),
    ])
    setLeads(l.data?.items || [])
    setTemplates(t.data || [])
    if (u?.data) { setUsage(u.data.usage); setHistory(u.data.history || []) }
  }
  useEffect(() => { loadAux() }, [])

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const generate = async () => {
    if (!form.leadId) { setError('Pick a lead first'); return }
    if (!form.productName || !form.valueProposition) { setError('Add product name and value proposition'); return }
    setLoading(true); setError(''); setResult(null); setWarnings([]); setSent('')
    try {
      const r = await fetch('/api/ai/generate-message', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(form) })
      const d = await r.json()
      if (!r.ok) { setError(d.error || d.message || 'Generation failed'); return }
      setResult(d.data); setWarnings(d.data?.warnings || [])
      loadAux()
    } finally { setLoading(false) }
  }

  const copy = () => { if (result?.message) { navigator.clipboard.writeText(result.message); setCopied(true); setTimeout(() => setCopied(false), 1500) } }

  const sendToOutreach = async () => {
    if (!result?.message || !form.leadId) return
    const r = await fetch('/api/outreach/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ leadId: form.leadId, content: result.message, messageType: form.messageType }) })
    setSent(r.ok ? 'Added to Outreach approval queue.' : 'Failed to queue.')
  }

  const saveTemplate = async () => {
    const name = prompt('Template name?'); if (!name) return
    await fetch('/api/ai/prompts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ ...form, name }) })
    loadAux()
  }
  const loadTemplate = (t: any) => setForm((f) => ({ ...f, messageType: t.messageType, tone: t.tone, length: t.length, productName: t.productName || '', valueProposition: t.valueProposition || '', industry: t.industry || '' }))
  const delTemplate = async (id: string) => { await fetch(`/api/ai/prompts/${id}`, { method: 'DELETE', credentials: 'same-origin' }); loadAux() }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2"><Sparkles size={22}/> AI Personalization</h1>
        <p className="text-sm text-neutral-500">Generate connection messages, follow-ups and sales pitches — personalized per lead.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Composer */}
        <div className="hx-card p-6 space-y-4">
          <Field label="Lead">
            <select value={form.leadId} onChange={(e) => set('leadId', e.target.value)} className="hx-input">
              <option value="">Select a lead…</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.firstName} {l.lastName}{l.company ? ` · ${l.company}` : ''}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Message type"><Select v={form.messageType} on={(v) => set('messageType', v)} opts={MESSAGE_TYPES} /></Field>
            <Field label="Tone"><Select v={form.tone} on={(v) => set('tone', v)} opts={TONES} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Length"><Select v={form.length} on={(v) => set('length', v)} opts={LENGTHS} /></Field>
            <Field label="Industry (optional)"><input value={form.industry} onChange={(e) => set('industry', e.target.value)} className="hx-input" placeholder="auto-detected" /></Field>
          </div>
          <Field label="Product / service"><input value={form.productName} onChange={(e) => set('productName', e.target.value)} className="hx-input" placeholder="e.g. HaneXes" /></Field>
          <Field label="Value proposition"><textarea value={form.valueProposition} onChange={(e) => set('valueProposition', e.target.value)} rows={2} className="hx-input resize-none" placeholder="What's in it for them?" /></Field>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button onClick={generate} disabled={loading} className="hx-btn-primary flex-1 disabled:opacity-50"><Sparkles size={16}/> {loading ? 'Generating…' : 'Generate'}</button>
            <button onClick={saveTemplate} title="Save as template" className="hx-btn-ghost"><Save size={16}/></button>
          </div>
          {usage && <p className="text-xs text-neutral-400">Today: {usage.generationsToday} generations · {usage.dailyTokensUsed} tokens</p>}
        </div>

        {/* Output + library */}
        <div className="space-y-6">
          <div className="hx-card p-6 min-h-[180px]">
            <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">Result</h3>
              {result && <div className="flex gap-2">
                <button onClick={copy} className="hx-btn-ghost text-xs px-2.5 py-1.5">{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Copied' : 'Copy'}</button>
                <button onClick={sendToOutreach} className="hx-btn-primary text-xs px-2.5 py-1.5"><Send size={14}/> To Outreach</button>
              </div>}
            </div>
            {warnings.length > 0 && <div className="mb-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700"><AlertTriangle size={13} className="mt-0.5"/><span>{warnings.join(' · ')}</span></div>}
            {result ? <p className="whitespace-pre-wrap text-sm text-neutral-800">{result.message}</p>
              : <p className="grid h-32 place-items-center text-sm text-neutral-400">Your personalized message appears here.</p>}
            {sent && <p className="mt-2 text-xs text-green-600">{sent}</p>}
          </div>

          <div className="hx-card p-6">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><BookMarked size={15}/> Prompt Library</h3>
            {templates.length === 0 ? <p className="text-sm text-neutral-400">Save your settings as reusable templates.</p> : (
              <div className="space-y-2">
                {templates.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
                    <button onClick={() => loadTemplate(t)} className="text-left">
                      <div className="font-medium">{t.name}</div>
                      <div className="text-xs text-neutral-500">{label(t.messageType)} · {label(t.tone)} · {t.length}</div>
                    </button>
                    <button onClick={() => delTemplate(t.id)} className="text-neutral-400 hover:text-red-600"><Trash2 size={14}/></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="hx-card p-6">
          <h3 className="mb-3 text-sm font-semibold">Recent generations</h3>
          <div className="space-y-2">
            {history.slice(0, 6).map((h) => (
              <div key={h.id} className="rounded-xl border px-3 py-2 text-sm">
                <div className="text-xs text-neutral-500">{label(h.messageType)} · {label(h.tone)} · {new Date(h.createdAt).toLocaleString()}</div>
                <p className="mt-1 line-clamp-2 text-neutral-700">{h.response}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-1.5 block text-sm font-medium">{label}</label>{children}</div>
}
function Select({ v, on, opts }: { v: string; on: (v: string) => void; opts: string[] }) {
  return <select value={v} onChange={(e) => on(e.target.value)} className="hx-input">{opts.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</option>)}</select>
}
