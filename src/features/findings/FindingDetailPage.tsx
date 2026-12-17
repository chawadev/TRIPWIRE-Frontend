import { useState } from 'react'
import { ArrowLeft, ExternalLink, FileText, GitBranch, ShieldAlert, Sparkles } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FindingStatusBadge, SeverityBadge } from '../../components/ui/Badge'
import { Panel } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { SkeletonPanel } from '../../components/ui/Skeleton'
import { useAppData } from '../../services/store'
import type { EvidenceLink } from '../../types'

const evidenceIcon = { jira: GitBranch, confluence: FileText, commit: GitBranch, finding: ShieldAlert } as const

export function FindingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { findings, decisions, loading, updateFindingStatus } = useAppData()
  const [busy, setBusy] = useState<string | null>(null)

  const finding = findings.find(f => f.id === id)
  const decision = finding ? decisions.find(d => d.id === finding.decisionId) : undefined

  if (loading) {
    return <div className="space-y-4"><SkeletonPanel><div className="h-28" /></SkeletonPanel><SkeletonPanel><div className="h-64" /></SkeletonPanel></div>
  }

  if (!finding) {
    return (
      <Panel>
        <div className="py-10 text-center">
          <h1 className="text-[18px] font-semibold text-ink">Finding not found</h1>
          <Link to="/findings" className="mt-4 inline-block text-[13px] font-medium text-action-blue hover:underline">Back to findings</Link>
        </div>
      </Panel>
    )
  }

  const act = async (status: 'Acknowledged' | 'Snoozed' | 'Resolved', key: string) => {
    setBusy(key)
    await updateFindingStatus(finding.id, status)
    setBusy(null)
  }

  return (
    <div className="space-y-5">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink">
        <ArrowLeft size={14} /> Back
      </button>

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={finding.severity} />
              <FindingStatusBadge status={finding.status} />
              <span className="text-[12px] text-ink-muted">Detected {new Date(finding.detectedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <h1 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight text-ink">{finding.title}</h1>
            <p className="mt-1 text-[13.5px] text-ink-muted">{finding.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {finding.status === 'New' && (
              <Button variant="primary" size="sm" loading={busy === 'ack'} onClick={() => act('Acknowledged', 'ack')}>Acknowledge</Button>
            )}
            {finding.status !== 'Resolved' && finding.status !== 'Snoozed' && (
              <Button variant="secondary" size="sm" loading={busy === 'snooze'} onClick={() => act('Snoozed', 'snooze')}>Snooze</Button>
            )}
            {finding.status !== 'Resolved' && (
              <Button variant="secondary" size="sm" loading={busy === 'resolve'} onClick={() => act('Resolved', 'resolve')}>Resolve</Button>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <Panel title="What happened">
            <p className="text-[13.5px] leading-relaxed text-ink">{finding.whatHappened}</p>
          </Panel>
          <Panel title="Why it matters">
            <p className="text-[13.5px] leading-relaxed text-ink">{finding.whyItMatters}</p>
          </Panel>
          <Panel title="Recommended review">
            <p className="text-[13.5px] leading-relaxed text-ink">{finding.recommendation}</p>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Affected decision">
            {decision ? (
              <button
                onClick={() => navigate(`/decisions/${decision.id}`)}
                className="flex w-full items-center justify-between rounded-[10px] border border-line bg-canvas/50 px-3.5 py-3 text-left transition-colors hover:border-ink-muted/30"
              >
                <div>
                  <div className="text-[13.5px] font-medium text-ink">{decision.title}</div>
                  <div className="text-[12px] text-ink-muted">{decision.reference} · {decision.owner}</div>
                </div>
                <span className="text-[12.5px] font-medium text-action-blue">Open →</span>
              </button>
            ) : (
              <p className="text-[13px] text-ink-muted">{finding.decisionTitle}</p>
            )}
          </Panel>

          <Panel title="Evidence" pad={false}>
            <ul className="divide-y divide-divider/70">
              {finding.evidence.map((e: EvidenceLink, i) => {
                const Icon = evidenceIcon[e.type] ?? FileText
                return (
                  <li key={i} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-canvas text-ink-muted">
                      <Icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-ink">{e.label}</div>
                      <div className="text-[12px] text-ink-muted">{e.detail}</div>
                    </div>
                    <ExternalLink size={13} className="text-ink-muted/50" />
                  </li>
                )
              })}
            </ul>
          </Panel>

          <Panel title="Detection">
            <p className="text-[13.5px] text-ink">{finding.detectionMethod}</p>
          </Panel>

          {finding.aiExplanation && (
            <Panel
              title={
                <span className="flex items-center gap-2">
                  <Sparkles size={14} className="text-brand-purple" /> Generated explanation
                </span>
              }
            >
              <p className="text-[13px] italic leading-relaxed text-ink-muted">{finding.aiExplanation}</p>
              <p className="mt-2 text-[11.5px] text-ink-muted/80">
                AI-generated summary for context only — not source evidence. Verify against the linked Jira/Confluence items above.
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
