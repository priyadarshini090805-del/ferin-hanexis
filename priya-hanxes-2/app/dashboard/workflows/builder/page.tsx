'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { MessageSquare, Clock, Trash2, Plus, ArrowLeft, GitBranch, Workflow as WfIcon } from 'lucide-react'

const UNIT_MIN: Record<string, number> = { minutes: 1, hours: 60, days: 1440 }

export default function WorkflowBuilder() {
  const workflowId = useSearchParams().get('id') || ''
  const [wf, setWf] = useState<any>(null)
  const [type, setType] = useState<'MESSAGE' | 'DELAY' | 'CONDITION'>('MESSAGE')
  const [template, setTemplate] = useState('Hi {{firstName}}, I came across {{company}} and wanted to connect.')
  const [delayVal, setDelayVal] = useState(2)
  const [delayUnit, setDelayUnit] = useState('days')
  const [condition, setCondition] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    if (!workflowId) return
    const r = await fetch(`/api/workflows/${workflowId}`, { credentials: 'same-origin' })
    const d = await r.json(); setWf(d.data)
  }
  useEffect(() => { load() }, [workflowId])

  const addStep = async () => {
    setBusy(true)
    try {
      const payload: any = { type }
      if (type === 'MESSAGE') payload.messageTemplate = template
      if (type === 'DELAY') payload.delayMinutes = delayVal * (UNIT_MIN[delayUnit] || 1)
      if (type === 'CONDITION') payload.condition = condition
      await fetch(`/api/workflows/${workflowId}/steps`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(payload) })
      await load()
    } finally { setBusy(false) }
  }
  const delStep = async (stepId: string) => {
    await fetch(`/api/workflows/${workflowId}/steps?stepId=${stepId}`, { method: 'DELETE', credentials: 'same-origin' })
    load()
  }

  const fmtDelay = (m?: number) => {
    if (!m) return '0 min'
    if (m % 1440 === 0) return `${m / 1440} day(s)`
    if (m % 60 === 0) return `${m / 60} hour(s)`
    return `${m} min`
  }

  if (!workflowId) return <div className="hx-card p-12 text-center text-neutral-500">Open a workflow from the Workflows list to edit its steps.</div>

  const steps = (wf?.steps || []).slice().sort((a: any, b: any) => a.stepNumber - b.stepNumber)

  return (
    <div className="space-y-6">
      <Link href="/dashboard/workflows" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-black"><ArrowLeft size={15}/> Workflows</Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2"><WfIcon size={22}/> {wf?.name || 'Workflow'} Builder</h1>
        <p className="text-sm text-neutral-500">Build a multi-step sequence. Delays schedule real follow-ups; messages enter the approval queue.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Sequence */}
        <div className="lg:col-span-3 space-y-3">
          {steps.length === 0 && <div className="hx-card p-10 text-center text-neutral-400">No steps yet — add your first below.</div>}
          {steps.map((s: any, i: number) => (
            <div key={s.id} className="relative">
              {i > 0 && <div className="absolute -top-3 left-6 h-3 w-px bg-neutral-300" />}
              <div className="hx-card hx-card-hover flex items-start gap-3 p-4">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-black text-white">
                  {s.type === 'MESSAGE' ? <MessageSquare size={16}/> : s.type === 'DELAY' ? <Clock size={16}/> : <GitBranch size={16}/>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Step {s.stepNumber} · {s.type}</div>
                  {s.type === 'MESSAGE' && <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">{s.messageTemplate}</p>}
                  {s.type === 'DELAY' && <p className="mt-1 text-sm text-neutral-700">Wait {fmtDelay(s.delayMinutes)} before the next step</p>}
                  {s.type === 'CONDITION' && <p className="mt-1 text-sm text-neutral-700">If: {s.condition}</p>}
                </div>
                <button onClick={() => delStep(s.id)} className="text-neutral-400 hover:text-red-600"><Trash2 size={15}/></button>
              </div>
            </div>
          ))}
        </div>

        {/* Add step */}
        <div className="lg:col-span-2">
          <div className="hx-card p-5 space-y-4 sticky top-4">
            <h3 className="text-sm font-semibold">Add step</h3>
            <div className="flex gap-1 rounded-xl border bg-white p-1">
              {(['MESSAGE', 'DELAY', 'CONDITION'] as const).map((t) => (
                <button key={t} onClick={() => setType(t)} className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium ${type === t ? 'bg-black text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>{t}</button>
              ))}
            </div>
            {type === 'MESSAGE' && (
              <div>
                <textarea value={template} onChange={(e) => setTemplate(e.target.value)} rows={5} className="hx-input resize-none" placeholder="Message template…" />
                <p className="mt-1.5 text-xs text-neutral-400">Merge tags: {'{{firstName}} {{lastName}} {{company}} {{jobTitle}}'}</p>
              </div>
            )}
            {type === 'DELAY' && (
              <div className="flex gap-2">
                <input type="number" min={1} value={delayVal} onChange={(e) => setDelayVal(parseInt(e.target.value) || 1)} className="hx-input w-24" />
                <select value={delayUnit} onChange={(e) => setDelayUnit(e.target.value)} className="hx-input"><option value="minutes">minutes</option><option value="hours">hours</option><option value="days">days</option></select>
              </div>
            )}
            {type === 'CONDITION' && <input value={condition} onChange={(e) => setCondition(e.target.value)} className="hx-input" placeholder="e.g. replied = false" />}
            <button onClick={addStep} disabled={busy} className="hx-btn-primary w-full disabled:opacity-50"><Plus size={16}/> {busy ? 'Adding…' : 'Add step'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
