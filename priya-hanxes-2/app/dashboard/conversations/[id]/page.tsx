'use client'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Send, Sparkles, Bot } from 'lucide-react'

export default function ConversationDetail() {
  const id = useParams().id as string
  const [conv, setConv] = useState<any>(null)
  const [input, setInput] = useState('')
  const [sender, setSender] = useState<'user' | 'lead'>('user')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loadingSug, setLoadingSug] = useState(false)
  const [loading, setLoading] = useState(true)
  const endRef = useRef<HTMLDivElement>(null)

  const load = async () => {
    const r = await fetch(`/api/conversations/${id}/messages`, { credentials: 'same-origin' })
    const d = await r.json(); setConv(d.data); setLoading(false)
  }
  useEffect(() => { if (id) load() }, [id])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [conv?.messages?.length])

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!input.trim()) return
    const content = input.trim(); setInput('')
    const r = await fetch(`/api/conversations/${id}/messages`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ sender, content }),
    })
    const d = await r.json()
    if (r.ok) setConv((p: any) => ({ ...p, messages: [...(p?.messages || []), d.data] }))
    setSuggestions([])
  }

  const suggest = async () => {
    setLoadingSug(true); setSuggestions([])
    try {
      const r = await fetch('/api/conversations/generate-suggestions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ conversationId: id }),
      })
      const d = await r.json()
      if (Array.isArray(d?.data?.suggestions)) setSuggestions(d.data.suggestions)
    } finally { setLoadingSug(false) }
  }

  if (loading) return <div className="hx-skeleton h-[70vh] rounded-2xl" />
  if (!conv) return <div className="hx-card p-12 text-center text-neutral-500">Conversation not found.</div>

  const lead = conv.lead
  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/conversations" className="rounded-lg p-2 hover:bg-neutral-100"><ArrowLeft size={18}/></Link>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-black text-white font-semibold">{(lead?.firstName?.[0] || '?').toUpperCase()}</div>
          <div>
            <div className="font-semibold">{lead ? `${lead.firstName} ${lead.lastName}` : 'Lead'}</div>
            <div className="text-xs text-neutral-500">{lead?.company || ''} · {conv.platform}</div>
          </div>
        </div>
      </div>

      <div className="hx-card flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {(conv.messages || []).length === 0 && <p className="py-12 text-center text-sm text-neutral-400">No messages yet. Send the first one, or log what the lead said.</p>}
          {(conv.messages || []).map((m: any) => (
            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${m.sender === 'user' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-800'}`}>
                {m.content}
                {m.isAiSuggested && <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] opacity-60"><Bot size={10}/>AI</span>}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {suggestions.length > 0 && (
          <div className="border-t bg-neutral-50 p-3">
            <div className="mb-1.5 text-xs font-medium text-neutral-500">AI suggestions</div>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => setInput(s)} className="rounded-xl border bg-white px-3 py-1.5 text-left text-xs hover:bg-neutral-50">{s}</button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={send} className="flex items-center gap-2 border-t p-3">
          <select value={sender} onChange={(e) => setSender(e.target.value as any)} className="hx-input w-24 shrink-0" title="Who is speaking">
            <option value="user">You</option><option value="lead">Lead</option>
          </select>
          <button type="button" onClick={suggest} disabled={loadingSug} title="AI suggestions" className="hx-btn-ghost shrink-0"><Sparkles size={16}/>{loadingSug ? '…' : ''}</button>
          <input value={input} onChange={(e) => setInput(e.target.value)} className="hx-input flex-1" placeholder="Type a message…" />
          <button type="submit" className="hx-btn-primary shrink-0"><Send size={16}/></button>
        </form>
      </div>
    </div>
  )
}
