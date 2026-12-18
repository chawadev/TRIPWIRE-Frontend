import { CheckCircle2, CircleDashed, Compass, Server, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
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

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-muted">
      {ok ? <CheckCircle2 size={13} className="text-status-healthy" /> : <CircleDashed size={13} />}
      {label}
    </span>
  )
}

export function SettingsPage() {
  const { site, projects, selectedProject, user } = useAppData()
  const [inForge, setInForge] = useState<boolean | null>(null)
  useEffect(() => { void isForge().then(setInForge) }, [])

  const selectedProjectName = projects.find(p => p.key === selectedProject)?.name

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Workspace configuration, integrations and monitoring preferences." />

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
