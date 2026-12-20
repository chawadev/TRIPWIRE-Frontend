import { CheckCircle2, CircleDashed, Compass, Mail, Server, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { useAppData } from '../../services/store'
import { isForge } from '../../services/forge'
import { useEffect, useState } from 'react'

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Panel title={title}>
      {description && <p className="mb-4 text-[13px] text-ink-muted">{description}</p>}
      <div className="space-y-3">{children}</div>
    </Panel>
  )
}

function Row({ label, value, action }: { label: string; value: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[10px] border border-line bg-canvas/40 px-4 py-3">
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium text-ink">{label}</div>
        <div className="truncate text-[12px] text-ink-muted">{value}</div>
      </div>
      {action}
    </div>
  )
}

function NotifySection({
  tenant,
  onSave,
}: {
  tenant: ReturnType<typeof useAppData>['tenant']
  onSave: (email: string, notifyResolved: boolean) => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [resolved, setResolved] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Hydrate once the tenant record arrives.
  useEffect(() => {
    if (tenant && email === '') {
      setEmail(tenant.notifyEmail ?? '')
      setResolved(tenant.notifyResolved ?? true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.notifyEmail])

  const save = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await onSave(email.trim(), resolved)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel title="Notifications" >
      <p className="mb-4 text-[13px] text-ink-muted">
        Tripwire emails you only when something needs attention — a new finding,
        a severity increase, or a resolution (if enabled below). Healthy
        evaluations never send mail.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[260px] flex-1">
          <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="alerts@yourteam.com"
            className="h-10 w-full rounded-[10px] border border-line bg-white pl-9 pr-3 text-[13.5px] text-ink placeholder:text-ink-muted/60 focus:border-action-blue/50 focus:outline-none"
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-muted">
          <input
            type="checkbox"
            checked={resolved}
            onChange={e => setResolved(e.target.checked)}
            className="h-4 w-4 rounded border-line accent-[#236afc]"
          />
          Email me when findings resolve
        </label>
        <Button variant="primary" size="sm" onClick={save} loading={saving}>
          {saved ? 'Saved' : 'Save'}
        </Button>
      </div>
      {error && <p className="mt-2 text-[12.5px] text-red-600">{error}</p>}
      {!email && !error && (
        <p className="mt-2 text-[12px] text-ink-muted">Leave empty to disable alert emails.</p>
      )}
    </Panel>
  )
}

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-muted">
      {ok ? <CheckCircle2 size={13} className="text-status-healthy" /> : <CircleDashed size={13} />}
      {label}
    </span>
  )
}

export function SettingsPage() {
  const { site, projects, selectedProject, user, tenant, updateNotifyPrefs } = useAppData()
  const [inForge, setInForge] = useState<boolean | null>(null)
  useEffect(() => { void isForge().then(setInForge) }, [])

  const selectedProjectName = projects.find(p => p.key === selectedProject)?.name

  const replayOnboarding = () => {
    try { localStorage.removeItem('tripwire-onboarding-done') } catch { /* ignore */ }
    window.location.reload()
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Workspace configuration, integrations and monitoring preferences." />

      <NotifySection tenant={tenant} onSave={updateNotifyPrefs} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Section title="Integrations" description="Connected sources that feed TRIPWIRE's monitoring and discovery.">
          <Row
            label="Jira"
            value={
              inForge
                ? `Connected via Atlassian Forge${site?.siteName ? ` · ${site.siteName}` : ''} — read-only project, issue and comment access`
                : 'Local development credentials (APP_ENV=development)'
            }
            action={<StatusDot ok label="Connected" />}
          />
          <Row
            label="Confluence"
            value="Not connected — Confluence evidence is not collected yet"
            action={<StatusDot ok={false} label="Not connected" />}
          />
          <Row
            label="GitHub"
            value="Not connected — commit evidence is not collected yet"
            action={<StatusDot ok={false} label="Not connected" />}
          />
        </Section>

        <Section title="Workspace">
          <Row label="Site" value={site?.siteName || 'Local development workspace'} />
          {site?.siteUrl && (
            <Row
              label="Site URL"
              value={site.siteUrl}
              action={
                <a href={site.siteUrl} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-action-blue hover:underline">
                  Open
                </a>
              }
            />
          )}
          <Row
            label="Discovery project"
            value={selectedProject ? `${selectedProjectName || selectedProject} (${selectedProject})` : 'All projects — choose one in the sidebar or on the Discovery page'}
            action={
              <Link to="/discovery" className="text-[12px] font-medium text-action-blue hover:underline">
                Manage
              </Link>
            }
          />
          <Row label="Signed in as" value={user?.displayName || 'Local developer (no Forge session)'} />
          <Row
            label="Onboarding"
            value="The first-run walkthrough — re-run it anytime"
            action={
              <button onClick={replayOnboarding} className="text-[12px] font-medium text-action-blue hover:underline">
                Replay
              </button>
            }
          />
        </Section>

        <Section title="Discovery & AI" description="How TRIPWIRE finds and analyses decisions.">
          <Row
            label="Decision discovery"
            value="Manual sync from the Discovery page — Jira issues and comments are analysed by Gemini for decision candidates"
            action={<Compass size={15} className="text-ink-muted" />}
          />
          <Row
            label="AI provider"
            value="Gemini — API key stays on the backend and is never exposed to the client"
            action={<StatusDot ok label="Configured" />}
          />
          <Row
            label="Tripwire generation"
            value="Gemini derives monitorable conditions from each decision's assumptions"
            action={<Zap size={15} className="text-ink-muted" />}
          />
        </Section>

        <Section title="Monitoring">
          <Row
            label="Tripwire evaluation"
            value="Tripwires are defined with their evaluation method; connected sources (Jira) can be checked, external metrics are listed as requirements"
            action={<Server size={15} className="text-ink-muted" />}
          />
          <Row
            label="Data isolation"
            value="All records are scoped to this installation — other Atlassian sites cannot see your data"
            action={<StatusDot ok label="Enforced" />}
          />
        </Section>
      </div>
    </div>
  )
}
