import { CheckCircle2, CircleDashed, Plug } from 'lucide-react'
import { PageHeader, Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'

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
      <div>
        <div className="text-[13.5px] font-medium text-ink">{label}</div>
        <div className="text-[12px] text-ink-muted">{value}</div>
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
  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Workspace configuration, integrations and monitoring preferences." />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Section title="Integrations" description="Connected sources that feed TRIPWIRE's monitoring and discovery.">
          <Row
            label="Jira"
            value="Connected as nexora.atlassian.net · Last sync 12 min ago"
            action={<StatusDot ok label="Healthy" />}
          />
          <Row
            label="Confluence"
            value="Connected · Last sync 1 hr ago · 3 stale pages flagged"
            action={<StatusDot ok={false} label="Degraded" />}
          />
          <Row
            label="GitHub"
            value="Not connected — commit evidence unavailable"
            action={<Button variant="secondary" size="sm" icon={<Plug size={13} />}>Connect</Button>}
          />
        </Section>

        <Section title="Workspace">
          <Row label="Organisation name" value="Nexora Technologies" action={<Button variant="secondary" size="sm">Edit</Button>} />
          <Row label="Default review period" value="Every 90 days" action={<Button variant="secondary" size="sm">Edit</Button>} />
          <Row label="Monitoring frequency" value="Tripwires checked every 15 minutes" action={<Button variant="secondary" size="sm">Edit</Button>} />
        </Section>

        <Section title="Team">
          <Row label="Decision owners" value="5 members · Amara Osei, Daniel Kim, Priya Nair, Sara Lindqvist, Tom Becker" action={<Button variant="secondary" size="sm">Manage</Button>} />
          <Row label="User roles" value="Admin, Editor, Viewer" action={<Button variant="secondary" size="sm">Manage</Button>} />
          <Row label="Notifications" value="Email + in-app for fired tripwires and critical findings" action={<Button variant="secondary" size="sm">Edit</Button>} />
        </Section>

        <Section title="AI configuration">
          <Row label="Provider" value="Configured via backend · keys never exposed to the client" action={<StatusDot ok label="Active" />} />
          <Row label="Extraction model" value="Set server-side by workspace admin" action={<Button variant="secondary" size="sm">View</Button>} />
          <Row label="Discovery scanning" value="Weekly scan of Jira + Confluence for decision candidates" action={<Button variant="secondary" size="sm">Edit</Button>} />
        </Section>
      </div>
    </div>
  )
}
