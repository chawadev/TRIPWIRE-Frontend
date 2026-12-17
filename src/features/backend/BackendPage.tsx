import { useState } from 'react'
import { CheckCircle2, Server, XCircle } from 'lucide-react'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { DEFAULT_API_BASE, getApiBase, setApiBase } from '../../services/backend'

export function BackendPage() {
  const [url, setUrl] = useState(getApiBase())
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)

  const handleSave = () => {
    setApiBase(url)
    setSaved(true)
    setTestResult(null)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    const target = (url.trim() || DEFAULT_API_BASE).replace(/\/+$/, '')
    try {
      const res = await fetch(`${target}/api/v1/discovery`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setTestResult({ ok: true, message: `Connected — ${Array.isArray(data) ? data.length : 0} discovery candidates returned.` })
    } catch (e) {
      setTestResult({ ok: false, message: `Cannot reach backend: ${e instanceof Error ? e.message : 'unknown error'}` })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Backend Connection"
        subtitle="Configure which Tripwire API server the dashboard talks to. Changes apply immediately to all pages."
      />

      <Panel title="API Base URL">
        <div className="space-y-4">
          <div>
            <label htmlFor="api-base" className="text-[13px] font-medium text-ink">Base URL</label>
            <p className="mt-0.5 text-[12.5px] text-ink-muted">
              Root of the Go backend — no trailing path needed. Default is <code className="rounded bg-canvas px-1 py-0.5 text-[12px]">{DEFAULT_API_BASE}</code>.
            </p>
            <div className="mt-2 flex gap-2">
              <input
                id="api-base"
                type="text"
                value={url}
                onChange={e => setUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSave()}
                placeholder={DEFAULT_API_BASE}
                className="h-10 flex-1 rounded-[10px] border border-line bg-white px-3.5 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-muted/60 focus:border-brand-purple/50"
              />
              <Button variant="primary" onClick={handleSave}>Save</Button>
              <Button variant="secondary" loading={testing} onClick={handleTest}>Test Connection</Button>
            </div>
            {saved && (
              <div className="mt-2 flex items-center gap-1.5 text-[12.5px] text-success-fg">
                <CheckCircle2 size={13} /> Saved — all API calls now use {getApiBase()}
              </div>
            )}
          </div>

          <div className="rounded-[10px] bg-canvas/70 px-4 py-3">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wide text-ink-muted">
              <Server size={13} /> Endpoints in use
            </div>
            <ul className="mt-2 space-y-1 font-mono text-[12px] text-ink-muted">
              <li>GET&nbsp;&nbsp;{getApiBase()}/api/v1/discovery</li>
              <li>POST {getApiBase()}/api/v1/integrations/jira/sync</li>
            </ul>
          </div>

          {testResult && (
            <div className={`flex items-start gap-2.5 rounded-[10px] border px-4 py-3 text-[13px] ${
              testResult.ok
                ? 'border-success/25 bg-success-bg text-success-fg'
                : 'border-danger/25 bg-danger-bg text-danger-fg'
            }`}>
              {testResult.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <XCircle size={15} className="mt-0.5 shrink-0" />}
              {testResult.message}
            </div>
          )}
        </div>
      </Panel>
    </div>
  )
}
