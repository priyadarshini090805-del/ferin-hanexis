'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Upload, FileSpreadsheet, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function ImportLeadsPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<any>(null)

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return
    const ok = /\.(csv|xlsx|xls)$/i.test(f.name)
    if (!ok) { setError('Please choose a .csv, .xlsx or .xls file'); return }
    setError(''); setFile(f); setResult(null)
  }

  const upload = async () => {
    if (!file) return
    setBusy(true); setError(''); setResult(null)
    try {
      const fd = new FormData(); fd.append('file', file)
      const r = await fetch('/api/leads/import', { method: 'POST', credentials: 'same-origin', body: fd })
      const d = await r.json()
      if (!r.ok) { setError(d.error || 'Import failed'); return }
      setResult(d.data?.stats || { successful: d.data?.importedCount })
    } catch { setError('Something went wrong') } finally { setBusy(false) }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/dashboard/leads" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-black"><ArrowLeft size={15}/> Back to leads</Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import Leads</h1>
        <p className="text-sm text-neutral-500">Upload a CSV or Excel file. Columns are auto-matched (name, email, company, phone, title, linkedin…).</p>
      </div>

      <label className="hx-card hx-card-hover flex cursor-pointer flex-col items-center justify-center gap-3 border-dashed p-10 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-neutral-100"><Upload className="text-neutral-500" /></div>
        <div>
          <div className="font-medium">{file ? file.name : 'Click to choose a file'}</div>
          <div className="text-xs text-neutral-500">CSV, XLSX or XLS · email column required</div>
        </div>
        <input type="file" accept=".csv,.xlsx,.xls" onChange={onFile} className="hidden" />
      </label>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {result ? (
        <div className="hx-card p-6 text-center animate-scale-in">
          <CheckCircle2 className="mx-auto mb-2 text-green-600" />
          <div className="text-lg font-semibold">Imported {result.successful ?? 0} leads</div>
          <div className="text-sm text-neutral-500">{result.total ? `${result.total} rows · ` : ''}{result.skipped ? `${result.skipped} skipped · ` : ''}{result.duplicates ? `${result.duplicates} duplicates` : ''}</div>
          <button onClick={() => router.push('/dashboard/leads')} className="hx-btn-primary mt-4">View leads</button>
        </div>
      ) : (
        <button onClick={upload} disabled={!file || busy} className="hx-btn-primary disabled:opacity-50">
          <FileSpreadsheet size={16}/> {busy ? 'Importing…' : 'Import file'}
        </button>
      )}
    </div>
  )
}
